"""Parse Stern NSRDS-7/30 salt sections from Surya ``page-NNNN.txt`` dumps.

Keeps full section text plus any parseable equilibrium K(T) / P(T) tables.
Does not invent missing table rows.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import math
import re
from dataclasses import asdict, dataclass, field
from typing import Any, Optional

_SLUG = re.compile(r"[^a-z0-9]+")
_SECTION_HEAD = re.compile(
    r"^(?:"
    r"CO\s*2\s*,\s*CO\s*,\s*and\s*O\s*2|"
    r"CO2\s*,\s*CO\s*,\s*and\s*O2|"
    r"SO\s*3\s*,\s*SO\s*2\s*,\s*and\s*O\s*2|"
    r"SO3\s*,\s*SO2\s*,\s*and\s*O2|"
    r"Aluminum|Antimony|Barium|Beryllium|Bismuth|Cadmium|Calcium|Cerium|"
    r"Cesium|Chromium|Cobalt|Copper|Gallium|Indium|Iron|Lanthanum|"
    r"Lead|Lithium|Magnesium|Manganese|Mercury|Nickel|Potassium|"
    r"Rare\s+Earths|Rubidium|Scandium|Silver|Sodium|Strontium|"
    r"Thallium|Thorium|Tin|Titanium|Uranium|Yttrium|Zinc|Zirconium"
    r")\s*$",
    re.IGNORECASE | re.MULTILINE,
)
# Exponent must keep its sign: ``10-4`` → e=-4 (not 10^(4)).
_SCI = re.compile(
    r"(?P<a>\d+(?:\.\d+)?)\s*[xX×]\s*10(?P<e>-?\d+)",
)
_FORMULA = re.compile(
    r"(?:\\text\{)?((?:[A-Z][a-z]?\d*){1,6}(?:CO3|SO4|SO3|NO3|NO2))(?:\})?",
)
_LATEX_TIMES = re.compile(r"\\times|\\cdot|×")
_LATEX_TEN = re.compile(r"10\s*\^\s*\{?\s*(-?\d+)\s*\}?")
_LATEX_CMD = re.compile(r"\\[a-zA-Z]+\{([^}]*)\}|\\[a-zA-Z]+")


@dataclass
class EquilibriumPoint:
    T_K: float
    logK: Optional[float] = None
    K: Optional[float] = None
    P_atm: Optional[float] = None


@dataclass
class SaltSection:
    """One compound section from a Stern monograph (metal salt or gas block).

    ``ocr_blocks`` keeps the full ordered Surya HTML stream for the section
    (density, transitions, thermo, liquid-density fit, decomposition table, …)
    so compound JSONs are not truncated to linearized text + K(T) points alone.
    """

    salt_id: str  # legacy field name; exported as compound_id
    name: str
    formula: Optional[str] = None
    pdf_pages: list[int] = field(default_factory=list)
    printed_pages: list[int] = field(default_factory=list)
    raw_text: str = ""
    reaction: Optional[str] = None
    gas: Optional[str] = None
    K_equals: Optional[str] = None
    table: list[EquilibriumPoint] = field(default_factory=list)
    table_source: Optional[str] = None
    ocr_blocks: list[dict[str, Any]] = field(default_factory=list)
    density: Optional[dict[str, Any]] = None
    transitions: Optional[dict[str, Any]] = None
    thermodynamic_data: Optional[dict[str, Any]] = None
    decomposition: Optional[dict[str, Any]] = None
    equations: list[dict[str, Any]] = field(default_factory=list)
    kind: str = "salt"  # salt | gas | variant | decomposition

    def to_dict(self) -> dict[str, Any]:
        from stern_nsrds.stern_json_values import SternJsonValues

        payload = asdict(self)
        compound_id = payload.pop("salt_id", None)
        payload.pop("pdf_pages", None)  # export printed_pages only
        payload["compound_id"] = compound_id
        if isinstance(payload.get("formula"), str):
            payload["formula"] = SternJsonValues.formula_token(payload["formula"])
        if isinstance(payload.get("reaction"), str):
            payload["reaction"] = SternJsonValues.detex(payload["reaction"])
        if isinstance(payload.get("raw_text"), str):
            payload["raw_text"] = SternJsonValues.detex(payload["raw_text"])
        if isinstance(payload.get("name"), str):
            payload["name"] = SternJsonValues.detex(payload["name"])
        blocks = payload.get("ocr_blocks")
        if isinstance(blocks, list):
            payload["ocr_blocks"] = [
                SternJsonValues.normalize_block(b) if isinstance(b, dict) else b
                for b in blocks
            ]
        # Prefer structured free-energy records for top-level ``table`` (no P_atm).
        decomp = payload.get("decomposition")
        if isinstance(decomp, dict) and decomp.get("records"):
            payload["table"] = decomp["records"]
        else:
            payload["table"] = [
                {
                    "T_K": p["T_K"],
                    "logK": p.get("logK"),
                    "K": p.get("K"),
                }
                for p in (payload.get("table") or [])
                if isinstance(p, dict)
            ]
        return payload


class SaltSectionParser:
    """Split OCR streams into salt sections and extract equilibrium tables."""

    @staticmethod
    def normalize_ocr_text(text: str) -> str:
        """Flatten common Surya LaTeX so numeric parsers see plain sci notation."""
        out = _LATEX_TIMES.sub(" x ", text)
        out = _LATEX_TEN.sub(r"10\1", out)
        out = _LATEX_CMD.sub(lambda m: m.group(1) or "", out)
        out = out.replace("{", "").replace("}", "")
        return out

    @staticmethod
    def sections_from_page_texts(
        pages: list[tuple[int, str]],
        *,
        printed_offset: int,
        source: str,
    ) -> list[SaltSection]:
        chunks: list[str] = []
        page_spans: list[tuple[int, int, int]] = []
        cursor = 0
        for pdf_page, text in pages:
            marker = f"\n<<<PDF_PAGE {pdf_page}>>>\n"
            start = cursor + len(marker)
            chunks.append(marker)
            chunks.append(text)
            cursor = start + len(text)
            page_spans.append((start, cursor, pdf_page))
        full = "".join(chunks)

        heads = list(_SECTION_HEAD.finditer(full))
        if not heads:
            return [
                SaltSection(
                    salt_id="full-monograph",
                    name="full-monograph",
                    pdf_pages=[p for p, _ in pages],
                    printed_pages=[
                        p - printed_offset for p, _ in pages if p > printed_offset
                    ],
                    raw_text="\n\n".join(t for _, t in pages),
                )
            ]

        sections: list[SaltSection] = []
        for i, match in enumerate(heads):
            title = match.group(0).strip()
            start = match.start()
            end = heads[i + 1].start() if i + 1 < len(heads) else len(full)
            body = full[start:end]
            pdf_pages = SaltSectionParser._pages_for_span(start, end, page_spans)
            printed = [p - printed_offset for p in pdf_pages if p > printed_offset]
            clean = re.sub(r"\n<<<PDF_PAGE \d+>>>\n", "\n", body).strip()
            section = SaltSection(
                salt_id=SaltSectionParser.slugify(title),
                name=title,
                pdf_pages=pdf_pages,
                printed_pages=printed,
                raw_text=clean,
            )
            SaltSectionParser._enrich(section, source=source, table_text=clean)
            sections.append(section)
        return sections

    @staticmethod
    def _pages_for_span(
        start: int,
        end: int,
        page_spans: list[tuple[int, int, int]],
    ) -> list[int]:
        return [pdf for lo, hi, pdf in page_spans if hi > start and lo < end]

    @staticmethod
    def slugify(title: str) -> str:
        base = _SLUG.sub("-", title.casefold()).strip("-")
        return base or "salt"

    @staticmethod
    def enrich_table_from_text(
        section: SaltSection,
        *,
        source: str,
        table_text: str,
        table_source: str,
    ) -> None:
        """Fill ``section.table`` from ``table_text`` if currently empty."""
        if section.table:
            return
        SaltSectionParser._enrich(section, source=source, table_text=table_text)
        if section.table:
            section.table_source = table_source

    @staticmethod
    def _is_gas_compound(name: str) -> bool:
        key = re.sub(r"\s+", "", name or "").casefold()
        return key.startswith("co2,co,ando2") or key.startswith("so3,so2,ando2")

    @staticmethod
    def _enrich(section: SaltSection, *, source: str, table_text: str) -> None:
        text = table_text
        norm = SaltSectionParser.normalize_ocr_text(text)

        if SaltSectionParser._is_gas_compound(section.name):
            section.kind = "gas"
            if "co2" in re.sub(r"\s+", "", section.name).casefold():
                section.formula = section.formula or "CO2"
                section.gas = "CO2/CO/O2"
                section.K_equals = section.K_equals or "K"
                section.reaction = (
                    section.reaction or "CO2(g) = CO(g) + 1/2 O2(g)"
                )
                section.salt_id = "co2-co-o2"
            else:
                section.formula = section.formula or "SO3"
                section.gas = "SO3/SO2/O2"
                section.K_equals = section.K_equals or "K"
                section.reaction = (
                    section.reaction or "SO3(g) = SO2(g) + 1/2 O2(g)"
                )
                section.salt_id = "so3-so2-o2"
            if not section.table:
                section.table = SaltSectionParser._parse_logk_table(norm)
                if section.table:
                    section.table_source = section.table_source or "surya"
            return

        formulas = _FORMULA.findall(norm)
        if formulas and not section.formula:
            prefer_anion = "CO3" if source == "30" else "SO4"
            name_key = re.sub(r"[^a-z]", "", section.name.casefold())
            # Prefer formula whose leading element letters match the section title
            # (avoids Cobalt sections absorbing Cs2CO3 from adjacent OCR blocks).
            element_prefixes = {
                "calcium": "Ca",
                "cesium": "Cs",
                "cobalt": "Co",
                "copper": "Cu",
                "iron": "Fe",
                "lead": "Pb",
                "lithium": "Li",
                "magnesium": "Mg",
                "manganese": "Mn",
                "nickel": "Ni",
                "potassium": "K",
                "sodium": "Na",
                "strontium": "Sr",
                "barium": "Ba",
                "zinc": "Zn",
                "cadmium": "Cd",
                "silver": "Ag",
                "mercury": "Hg",
            }
            prefix = element_prefixes.get(name_key)
            picked = SaltSectionParser._pick_principal_formula(
                formulas,
                prefer_anion=prefer_anion,
                element_prefix=prefix,
                norm=norm,
            )
            section.formula = re.sub(r"[^A-Za-z0-9]", "", picked)
            section.salt_id = (
                f"{SaltSectionParser.slugify(section.name)}-"
                f"{SaltSectionParser.slugify(section.formula)}"
            )

        if source == "30":
            section.gas = section.gas or "CO2"
            section.K_equals = section.K_equals or "P_CO2"
            if section.formula and not section.reaction:
                oxide = section.formula.replace("CO3", "O")
                section.reaction = f"{section.formula}(s) = {oxide}(s) + CO2(g)"
            if not section.table:
                section.table = SaltSectionParser._parse_logk_table(norm)
                if section.table:
                    section.table_source = section.table_source or "surya"
        else:
            section.gas = section.gas or "SO2/SO3/O2"
            section.K_equals = section.K_equals or "P_total"
            if section.formula and not section.reaction:
                section.reaction = (
                    f"{section.formula}(s) = MO(s) + SO2(g) + 1/2 O2(g) "
                    f"(and SO3 channel; Stern NSRDS-7)"
                )
            if not section.table:
                section.table = SaltSectionParser._parse_total_pressure_table(norm)
                if section.table:
                    section.table_source = section.table_source or "surya"

    @staticmethod
    def _pick_principal_formula(
        formulas: list[str],
        *,
        prefer_anion: str,
        element_prefix: Optional[str],
        norm: str,
    ) -> str:
        """Choose the section's main salt formula.

        Copper NSRDS-7 mentions ``Cu2SO4`` once (“oxidizes in air”) then documents
        ``CuSO4`` throughout (“Decomposition of CuSO4”). Prefer the formula named
        in a Decomposition heading, else the most frequent candidate.
        """
        cleaned = [re.sub(r"[^A-Za-z0-9]", "", f) for f in formulas]
        cleaned = [f for f in cleaned if f]
        candidates = [
            f
            for f in cleaned
            if prefer_anion in f
            and (element_prefix is None or f.startswith(element_prefix))
        ]
        if not candidates:
            candidates = [f for f in cleaned if prefer_anion in f] or cleaned
        decomp = re.search(
            rf"Decomposition\s+of\s+([A-Za-z0-9]*{re.escape(prefer_anion)}[A-Za-z0-9]*)",
            norm,
            re.IGNORECASE,
        )
        if decomp:
            named = re.sub(r"[^A-Za-z0-9]", "", decomp.group(1))
            if named in candidates:
                return named
            if element_prefix and named.startswith(element_prefix) and prefer_anion in named:
                return named
        # Frequency, then shorter token (CuSO4 over Cu2SO4 on a tie).
        return min(candidates, key=lambda f: (-norm.count(f), len(f)))

    @staticmethod
    def _parse_sci(token: str) -> Optional[float]:
        token = token.strip().replace("−", "-").replace("~", "-")
        m = _SCI.search(token)
        if m:
            try:
                exp = int(m.group("e"))
                if abs(exp) > 80:
                    return None
                return float(m.group("a")) * (10.0 ** exp)
            except (ValueError, OverflowError):
                return None
        try:
            return float(token)
        except ValueError:
            return None

    @staticmethod
    def _parse_logk_table(text: str) -> list[EquilibriumPoint]:
        """Line-oriented: first number = T, last plain number before sci = logK, last sci = K."""
        points: list[EquilibriumPoint] = []
        seen_T: set[float] = set()
        for line in text.splitlines():
            cleaned = line.replace("−", "-").replace("~", "-")
            sci_matches = list(_SCI.finditer(cleaned))
            if sci_matches:
                if SaltSectionParser._parse_sci(sci_matches[-1].group(0)) is None:
                    continue
                before = cleaned[: sci_matches[-1].start()]
                nums = re.findall(r"[-+]?\d+(?:\.\d+)?", before)
                if len(nums) < 2:
                    continue
                try:
                    T = float(nums[0].strip("()"))
                    logK = float(nums[-1])
                except ValueError:
                    continue
            else:
                # High-T rows sometimes print plain K (e.g. 1.84) without ×10^n
                nums = re.findall(r"[-+]?\d+(?:\.\d+)?", cleaned)
                if len(nums) < 3:
                    continue
                try:
                    T = float(nums[0].strip("()"))
                    logK = float(nums[-2])
                    plain_K = float(nums[-1])
                except ValueError:
                    continue
                if T < 1000 or not (-1.5 <= logK <= 2.0) or plain_K <= 0:
                    continue
            if T < 200 or T > 2500 or T in seen_T:
                continue
            if not (-40.0 <= logK <= 5.0):
                continue
            # Prefer logK for P (printed column); sci OCR of K is often sign-garbled.
            P = 10.0 ** logK
            if P <= 0 or not math.isfinite(P):
                continue
            seen_T.add(T)
            points.append(EquilibriumPoint(T_K=T, logK=logK, K=P, P_atm=None))
        points.sort(key=lambda p: p.T_K)
        # Keep only rows with non-decreasing logK vs T (Stern K rises with T).
        points = SaltSectionParser._filter_monotonic_logk(points)
        return SaltSectionParser._maybe_fix_surya_t_shift(points)

    @staticmethod
    def _filter_monotonic_logk(
        points: list[EquilibriumPoint],
    ) -> list[EquilibriumPoint]:
        if len(points) < 2:
            return points
        kept: list[EquilibriumPoint] = [points[0]]
        for p in points[1:]:
            prev = kept[-1]
            if p.logK is None or prev.logK is None:
                continue
            if p.logK + 0.05 < prev.logK:
                # Drop the earlier outlier if this point restores the trend
                if len(kept) == 1 and p.logK < -10:
                    kept[0] = p
                continue
            kept.append(p)
        return kept

    @staticmethod
    def _maybe_fix_surya_t_shift(
        points: list[EquilibriumPoint],
    ) -> list[EquilibriumPoint]:
        """Repair common Surya off-by-100 K label shift on Stern free-energy tables.

        When the first log K is a 298.15 K value (≲ −18) but the printed T label
        starts at ≥350 K, subtract 100 K (first point → 298.15). Does not invent
        log K / K — only realigns T labels to the Stern grid.
        """
        if len(points) < 6:
            return points
        ordered = sorted(points, key=lambda p: p.T_K)
        first = ordered[0]
        if first.logK is None or first.logK > -18.0 or first.T_K < 350.0:
            return points
        fixed: list[EquilibriumPoint] = []
        for i, p in enumerate(ordered):
            T = 298.15 if i == 0 else p.T_K - 100.0
            fixed.append(
                EquilibriumPoint(T_K=T, logK=p.logK, K=p.K, P_atm=p.P_atm)
            )
        return fixed

    @staticmethod
    def _parse_total_pressure_table(text: str) -> list[EquilibriumPoint]:
        points: list[EquilibriumPoint] = []
        seen_T: set[float] = set()
        idx = re.search(r"Equilibrium\s+pressures", text, re.IGNORECASE)
        block = text[idx.start() :] if idx else text
        for line in block.splitlines():
            nums = list(_SCI.finditer(line.replace("−", "-").replace("~", "-")))
            t_m = re.match(r"\s*\(?(\d{3,4}(?:\.\d+)?)\)?", line)
            if not t_m or len(nums) < 1:
                continue
            T = float(t_m.group(1))
            if T < 200 or T > 2500 or T in seen_T:
                continue
            P = SaltSectionParser._parse_sci(nums[-1].group(0))
            if P is None or P <= 0 or not math.isfinite(P):
                continue
            if len(nums) < 3 and P > 10:
                continue
            seen_T.add(T)
            points.append(
                EquilibriumPoint(T_K=T, logK=math.log10(P), K=P, P_atm=P)
            )
        points.sort(key=lambda p: p.T_K)
        return points
