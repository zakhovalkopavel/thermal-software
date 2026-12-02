"""Parse Stern pages from Surya ``page-NNNN.ocr.json`` HTML blocks.

Layout (Stern monographs):

- **NSRDS-30:** a page often opens with a **full-width** decomposition heading +
  wide K(T) table(s); **below** that, a **two-column** band with other element
  sections (e.g. Cesium | Cobalt). Block order in ``.ocr.json`` often emits both
  column titles first, then left-column body, then right-column body — route by
  formula/element hints. Linearized ``page-NNNN.txt`` can dump the wide table
  *after* the two-column text; do not rely on it for table↔salt binding.
- **NSRDS-7:** most pages are **two columns** (left: free-energy / reactions;
  right: equilibrium pressures or the next element). Prefer HTML ``<table>``
  blocks for Total-P / log-K digits.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from stern_nsrds.parse_salt_sections import (
    EquilibriumPoint,
    SaltSection,
    SaltSectionParser,
)
from stern_nsrds.stern_block_roles import SternBlockRoles
from stern_nsrds.stern_structured_tables import SternStructuredTables

_TAG = re.compile(r"<[^>]+>")
_SUB = re.compile(r"<sub>(.*?)</sub>", re.I | re.S)
_SUP = re.compile(r"<sup>(.*?)</sup>", re.I | re.S)
_MATH = re.compile(r"<math>(.*?)</math>", re.I | re.S)
_TR = re.compile(r"<tr\b[^>]*>(.*?)</tr>", re.I | re.S)
_TD = re.compile(r"<t[hd]\b[^>]*>(.*?)</t[hd]>", re.I | re.S)
_ELEMENT = re.compile(
    r"^(?:Aluminum|Antimony|Barium|Beryllium|Bismuth|Cadmium|Calcium|Cerium|"
    r"Cesium|Chromium|Cobalt|Copper|Gallium|Indium|Iron|Lanthanum|"
    r"Lead|Lithium|Magnesium|Manganese|Mercury|Nickel|Potassium|"
    r"Rare\s+Earths|Rubidium|Scandium|Silver|Sodium|Strontium|"
    r"Thallium|Thorium|Tin|Titanium|Uranium|Yttrium|Zinc|Zirconium)$",
    re.I,
)
# Gas-data sections between Units and the first metal (Contents).
_GAS_COMPOUND = re.compile(
    r"^(?:"
    r"CO\s*2\s*,\s*CO\s*,\s*and\s*O\s*2|"
    r"CO2\s*,\s*CO\s*,\s*and\s*O2|"
    r"SO\s*3\s*,\s*SO\s*2\s*,\s*and\s*O\s*2|"
    r"SO3\s*,\s*SO2\s*,\s*and\s*O2"
    r")\s*$",
    re.I,
)
_DECOMP = re.compile(r"^Decomposition\s+of\s+(.+)$", re.I)
# Polymorph under a decomposition (A. Calcite). NSRDS-7 uses A/B/C for
# Free energies / Equilibrium constants / pressures — keep those in-parent.
_VARIANT = re.compile(
    r"^[A-Z]\.\s+(?!Equilibrium\b)(?!Thermodynamic\b)(?!Free\s+energies\b)(\S.+)$",
    re.I,
)
_SCI = re.compile(
    r"(?P<a>\d+(?:\.\d+)?)\s*(?:\\times|×|x)\s*10\s*(?:\^)?\s*\{?(?P<e>-?\d+)\}?",
    re.I,
)
_LATEX_TEXT = re.compile(r"\\text\{([^}]*)\}")
_UNITISH = re.compile(r"\b(J|kJ|deg|cal|mol)\b", re.I)

# Hints for two-column body routing when Surya emits both titles before bodies.
_ELEMENT_BODY_HINTS: dict[str, tuple[str, ...]] = {
    "cesium": ("cs2co3", "cs2o", "cs₂co₃"),
    "cobalt": ("coco3", "coo", "spherocobaltite"),
    "calcium": ("caco3", "cao", "calcite", "aragonite"),
    "sodium": ("na2co3", "na2so4", "na2o"),
    "potassium": ("k2co3", "k2so4", "k2o"),
    "barium": ("baco3", "baso4", "bao"),
    "strontium": ("srco3", "srso4", "sro"),
    "magnesium": ("mgco3", "mgso4", "mgo"),
    "lithium": ("li2co3", "li2so4", "li2o"),
    "silver": ("ag2co3", "ag2o"),
    "manganese": ("mnco3", "mnso4", "mno"),
    "copper": ("cuso4", "cuco3", "cuo"),
    "lead": ("pbso4", "pbco3", "pbo"),
    "zinc": ("znso4", "znco3", "zno"),
    "mercury": ("hgso4", "hg2so4", "hgo"),
    "thorium": ("thso4", "th(so4)"),
    "aluminum": ("al2(so4)", "al2so4"),
    "beryllium": ("beso4", "beo"),
    "cerium": ("ceso4", "ce2(so4)"),
}


@dataclass
class _BlockBucket:
    title: str
    kind: str  # element | decomposition | variant
    parts: list[tuple[int, str]] = field(default_factory=list)  # (pdf_page, html)
    pdf_pages: list[int] = field(default_factory=list)

    @property
    def html_parts(self) -> list[str]:
        return [h for _, h in self.parts]

    @property
    def body_len(self) -> int:
        # Title-only buckets have a single short heading block.
        return sum(len(h) for _, h in self.parts[1:])


class OcrBlockParser:
    """Build salt sections from Surya OCR JSON block streams."""

    @staticmethod
    def pdf_page_from_name(name: str) -> int | None:
        """``page-0048.ocr.json`` / ``page-0048.txt`` → 48."""
        m = re.match(r"page-(\d+)", name)
        return int(m.group(1)) if m else None

    @staticmethod
    def sections_from_ocr_dir(
        ocr_dir: Path,
        *,
        source: str,
        printed_offset: int,
        pdf_pages: list[int] | None = None,
    ) -> list[SaltSection]:
        page_nums = pdf_pages or sorted(
            {
                n
                for p in ocr_dir.glob("page-*.ocr.json")
                if (n := OcrBlockParser.pdf_page_from_name(p.name)) is not None
            }
        )
        buckets: list[_BlockBucket] = []
        current: Optional[_BlockBucket] = None
        # When two element titles arrive back-to-back (two-column band), keep both
        # open and route subsequent bodies by formula / element hints.
        column_pair: list[_BlockBucket] = []

        def ensure(title: str, kind: str, pdf_page: int) -> _BlockBucket:
            nonlocal current, column_pair
            current = _BlockBucket(title=title, kind=kind, pdf_pages=[pdf_page])
            buckets.append(current)
            if kind != "element":
                column_pair = []
            return current

        def append_html(bucket: _BlockBucket, html: str, pdf_page: int) -> None:
            bucket.parts.append((pdf_page, html))
            if pdf_page not in bucket.pdf_pages:
                bucket.pdf_pages.append(pdf_page)

        def route_body(html: str, plain: str, pdf_page: int) -> None:
            nonlocal current
            if len(column_pair) == 2:
                target = OcrBlockParser._pick_column(column_pair, plain)
                append_html(target, html, pdf_page)
                current = target
                return
            if current is None:
                ensure(f"page-{pdf_page:04d}", "element", pdf_page)
            assert current is not None
            append_html(current, html, pdf_page)

        for pdf_page in page_nums:
            path = ocr_dir / f"page-{pdf_page:04d}.ocr.json"
            if not path.is_file():
                continue
            payload = json.loads(path.read_text(encoding="utf-8"))
            for block in payload.get("blocks") or []:
                html = (block.get("html") or "").strip()
                if not html or block.get("skipped"):
                    continue
                plain = OcrBlockParser.html_to_text(html).strip()
                if not plain:
                    if current is not None and "<table" in html.casefold():
                        route_body(html, plain, pdf_page)
                    continue

                # Decomposition heading: merge into the open element salt when the
                # metal matches (Sodium → Decomposition of Na2CO3 on the next page).
                m_de = _DECOMP.search(plain)
                if m_de and len(plain) < 80:
                    frag = m_de.group(1).strip()
                    if current is not None and OcrBlockParser._decomp_continues(
                        current, frag
                    ):
                        append_html(current, html, pdf_page)
                        column_pair = []
                    else:
                        ensure(
                            f"Decomposition of {frag}",
                            "decomposition",
                            pdf_page,
                        )
                        append_html(current, html, pdf_page)
                    continue

                # Gas compound block (CO2/CO/O2 or SO3/SO2/O2) before metals
                if _GAS_COMPOUND.match(plain):
                    ensure(plain, "gas", pdf_page)
                    append_html(current, html, pdf_page)
                    column_pair = []
                    continue

                # Two-column / lower-band element heading
                if _ELEMENT.match(plain):
                    prev = current
                    # Back-to-back titles → open a two-column pair
                    if (
                        prev is not None
                        and prev.kind == "element"
                        and prev.body_len == 0
                        and len(prev.parts) <= 1
                    ):
                        ensure(plain, "element", pdf_page)
                        append_html(current, html, pdf_page)
                        column_pair = [prev, current]
                    else:
                        ensure(plain, "element", pdf_page)
                        append_html(current, html, pdf_page)
                        column_pair = []
                    continue

                # Polymorph variants under a decomposition (A. Calcite, B. Aragonite)
                if _VARIANT.match(plain) and current is not None and current.kind in {
                    "decomposition",
                    "variant",
                }:
                    parent = current.title
                    if current.kind == "variant":
                        for b in reversed(buckets):
                            if b.kind == "decomposition":
                                parent = b.title
                                break
                    ensure(f"{plain} ({parent})", "variant", pdf_page)
                    append_html(current, html, pdf_page)
                    continue

                route_body(html, plain, pdf_page)

        sections: list[SaltSection] = []
        for bucket in buckets:
            raw = "\n".join(
                OcrBlockParser.html_to_text(h) for h in bucket.html_parts
            ).strip()
            ocr_blocks = SternBlockRoles.assemble(
                bucket.parts,
                html_to_text=OcrBlockParser.html_to_text,
                table_rows=OcrBlockParser._table_rows,
            )
            # Equilibrium K(T) only from role-tagged equilibrium / log-K tables
            eq_htmls = [
                str(b["html"])
                for b in ocr_blocks
                if b.get("role") == "equilibrium_table"
                or (
                    b.get("role") == "table"
                    and "log" in str(b.get("text", "")).casefold()
                )
            ]
            if not eq_htmls:
                eq_htmls = [
                    h for h in bucket.html_parts if "<table" in h.casefold()
                ]
            table_pts = OcrBlockParser.tables_to_equilibrium_points(
                eq_htmls, source=source
            )
            printed = [
                p - printed_offset for p in bucket.pdf_pages if p > printed_offset
            ]
            section = SaltSection(
                salt_id=SaltSectionParser.slugify(bucket.title),
                name=bucket.title,
                pdf_pages=list(bucket.pdf_pages),
                printed_pages=printed,
                raw_text=raw,
                table=table_pts,
                table_source="ocr-json-html" if table_pts else None,
                ocr_blocks=ocr_blocks,
                kind=(
                    "gas"
                    if bucket.kind == "gas"
                    else (
                        "variant"
                        if bucket.kind == "variant"
                        else (
                            "decomposition"
                            if bucket.kind == "decomposition"
                            else "salt"
                        )
                    )
                ),
            )
            SaltSectionParser._enrich(section, source=source, table_text=raw)
            if table_pts:
                section.table = table_pts
                section.table_source = "ocr-json-html"
            SternStructuredTables.attach_to_section(section)
            if section.formula is None:
                frag = OcrBlockParser._formula_from_title(bucket.title)
                if frag:
                    section.formula = frag
                else:
                    # Element section: formula from Density/Decomposition captions
                    for b in ocr_blocks:
                        text = str(b.get("text") or "")
                        m = re.search(
                            r"(?:Density|Decomposition|Transitions)\s+of\s+(\S+)",
                            text,
                            re.I,
                        )
                        if m:
                            cand = OcrBlockParser._formula_from_title(
                                f"Decomposition of {m.group(1)}"
                            )
                            if cand:
                                section.formula = cand
                                break
            sections.append(section)
        return sections

    @staticmethod
    def _decomp_continues(bucket: _BlockBucket, decomp_frag: str) -> bool:
        """True when ``Decomposition of Na2CO3`` belongs to open ``Sodium`` etc."""
        frag = re.sub(r"[^A-Za-z0-9]", "", decomp_frag)
        frag = _LATEX_TEXT.sub(r"\1", frag)
        frag = re.sub(r"[^A-Za-z0-9]", "", frag)
        if not frag:
            return False
        name_key = re.sub(r"[^a-z]", "", bucket.title.casefold())
        # Element title → metal prefix of the salt formula
        prefixes = {
            "aluminum": "Al",
            "barium": "Ba",
            "beryllium": "Be",
            "cadmium": "Cd",
            "calcium": "Ca",
            "cerium": "Ce",
            "cesium": "Cs",
            "cobalt": "Co",
            "copper": "Cu",
            "iron": "Fe",
            "lead": "Pb",
            "lithium": "Li",
            "magnesium": "Mg",
            "manganese": "Mn",
            "mercury": "Hg",
            "nickel": "Ni",
            "potassium": "K",
            "silver": "Ag",
            "sodium": "Na",
            "strontium": "Sr",
            "thorium": "Th",
            "zinc": "Zn",
        }
        if bucket.kind == "element":
            prefix = prefixes.get(name_key)
            if prefix and frag.startswith(prefix):
                return True
        if bucket.kind in {"decomposition", "variant"}:
            existing = OcrBlockParser._formula_from_title(bucket.title) or ""
            if existing and (
                existing == frag
                or frag.startswith(existing)
                or existing.startswith(frag)
            ):
                return True
        # Already captured Density/Transitions of the same formula in this bucket
        blob = re.sub(
            r"[^A-Za-z0-9]",
            "",
            "".join(OcrBlockParser.html_to_text(h) for h in bucket.html_parts),
        )
        return bool(frag and frag in blob)

    @staticmethod
    def _pick_column(pair: list[_BlockBucket], plain: str) -> _BlockBucket:
        left, right = pair[0], pair[1]
        key = plain.casefold().replace(" ", "")
        scores = [0, 0]
        for i, bucket in enumerate(pair):
            name = re.sub(r"[^a-z]", "", bucket.title.casefold())
            hints = _ELEMENT_BODY_HINTS.get(name, ())
            for h in hints:
                if h.replace(" ", "") in key:
                    scores[i] += 2
            if name and name in key:
                scores[i] += 1
        if scores[1] > scores[0]:
            return right
        # Default: keep unhinted blocks on the left column until a right-side
        # formula/element hint wins (Surya often emits left body, then right).
        return left

    @staticmethod
    def _formula_from_title(title: str) -> Optional[str]:
        frag = _DECOMP.sub(r"\1", title)
        frag = _LATEX_TEXT.sub(r"\1", frag)
        frag = re.sub(r"\\[a-zA-Z]+", "", frag)
        frag = frag.replace("{", "").replace("}", "").replace("_", "")
        frag = re.sub(r"^[A-Z]\.\s*", "", frag)
        # Prefer a recognizable salt token (keeps Al2(SO4)3, Th(SO4)2, …)
        m = re.search(
            r"((?:[A-Z][a-z]?\d*){1,6}(?:\((?:SO4|CO3|NO3)\)\d*|(?:SO4|CO3|NO3)\d*))",
            frag,
        )
        if m:
            return re.sub(r"[^A-Za-z0-9]", "", m.group(1))
        frag = re.sub(r"[^A-Za-z0-9]", "", frag)
        return frag or None

    @staticmethod
    def html_to_text(html: str) -> str:
        text = _MATH.sub(lambda m: m.group(1), html)
        text = _SUB.sub(lambda m: m.group(1), text)
        text = _SUP.sub(lambda m: m.group(1), text)
        text = text.replace("&nbsp;", " ").replace("&amp;", "&")
        text = _TAG.sub(" ", text)
        text = re.sub(r"\s+", " ", text)
        return text.strip()

    @staticmethod
    def tables_to_equilibrium_points(
        table_htmls: list[str],
        *,
        source: str,
    ) -> list[EquilibriumPoint]:
        points: list[EquilibriumPoint] = []
        for html in table_htmls:
            rows = OcrBlockParser._table_rows(html)
            if len(rows) < 2:
                continue
            header = " ".join(rows[0]).casefold()
            if source == "30":
                joined_head = " ".join(rows[0][:2] if rows else []).casefold()
                joined_head2 = " ".join(rows[1]).casefold() if len(rows) > 1 else ""
                if "log" not in header and "log" not in joined_head2:
                    if "density" in header or "phase change" in header:
                        continue
                    if "log" not in joined_head and "k" not in header:
                        # Skip non-equilibrium tables (S°, ΔHf, transitions)
                        if not any("log" in " ".join(r).casefold() for r in rows[:3]):
                            continue
                points.extend(OcrBlockParser._rows_carbonate_logk(rows))
            else:
                if "total" in header or "so2" in header or "pressure" in header:
                    points.extend(OcrBlockParser._rows_sulfate_total(rows))
                elif "log" in header:
                    points.extend(OcrBlockParser._rows_carbonate_logk(rows))
                else:
                    points.extend(OcrBlockParser._rows_sulfate_total(rows))
        by_T: dict[float, EquilibriumPoint] = {}
        for p in points:
            by_T[p.T_K] = p
        ordered = sorted(by_T.values(), key=lambda p: p.T_K)
        # Only apply the global −100 K repair when the first retained point still
        # looks like a shifted 298.15 K row (T≥350, very negative log K).
        if ordered and ordered[0].T_K >= 350.0:
            return SaltSectionParser._maybe_fix_surya_t_shift(ordered)
        return ordered

    @staticmethod
    def _table_rows(html: str) -> list[list[str]]:
        rows: list[list[str]] = []
        for tr in _TR.finditer(html):
            cells = [
                OcrBlockParser.html_to_text(td.group(1))
                for td in _TD.finditer(tr.group(1))
            ]
            if cells:
                rows.append(cells)
        return rows

    @staticmethod
    def _parse_sci(token: str) -> Optional[float]:
        token = token.replace("−", "-").replace("~", "-")
        m = _SCI.search(token)
        if not m:
            try:
                return float(token)
            except ValueError:
                return None
        try:
            exp = int(m.group("e"))
            if abs(exp) > 80:
                return None
            return float(m.group("a")) * (10.0 ** exp)
        except (ValueError, OverflowError):
            return None

    @staticmethod
    def _rows_carbonate_logk(rows: list[list[str]]) -> list[EquilibriumPoint]:
        """Parse Stern free-energy tables; detect unit-row T label shift.

        Surya often parks unit labels on the 298.15 K row and prints every later
        T label ~100 K high. Collect printed T + log K, then apply
        ``_maybe_fix_surya_t_shift`` (first → 298.15, rest −100 K).
        """
        points: list[EquilibriumPoint] = []
        saw_unit_row = False
        prev_T: Optional[float] = None
        for cells in rows:
            if len(cells) < 3:
                continue
            row_blob = " ".join(cells)
            T = None
            for c in cells[:2]:
                c0 = c.strip("() ")
                try:
                    T = float(c0)
                    break
                except ValueError:
                    continue

            logK = OcrBlockParser._logk_from_cells(cells, T)
            # Unit / header echo: T≈298 or empty T, units in cells, no log K
            if logK is None and _UNITISH.search(row_blob):
                if T is None or 290.0 <= T <= 310.0:
                    saw_unit_row = True
                    if T is not None:
                        prev_T = T
                    continue
            if logK is None:
                continue
            if T is None and prev_T is not None and saw_unit_row:
                T = prev_T + 100.0
            if T is None or T < 200 or T > 2500:
                continue
            P = 10.0 ** logK
            if not math.isfinite(P) or P <= 0:
                continue
            # Carbonate free-energy table: K is the source column (K = P_gas).
            # Do not invent a P_atm field that Stern does not print.
            points.append(EquilibriumPoint(T_K=T, logK=logK, K=P, P_atm=None))
            prev_T = T
        points.sort(key=lambda p: p.T_K)
        points = SaltSectionParser._filter_monotonic_logk(points)
        # Shift only when the unit row ate the 298.15 label (first data T≥350).
        if saw_unit_row and points and points[0].T_K >= 350.0:
            points = OcrBlockParser._shift_t_after_unit_row(points)
        return points

    @staticmethod
    def _shift_t_after_unit_row(
        points: list[EquilibriumPoint],
    ) -> list[EquilibriumPoint]:
        """Realign T labels when the 298.15 K row was units-only (printed T ≈ +100 K)."""
        if len(points) < 2:
            return points
        ordered = sorted(points, key=lambda p: p.T_K)
        first = ordered[0]
        if first.logK is None or first.logK > -18.0 or first.T_K < 350.0:
            return points
        fixed: list[EquilibriumPoint] = []
        for i, p in enumerate(ordered):
            T = 298.15 if i == 0 else p.T_K - 100.0
            fixed.append(
                EquilibriumPoint(T_K=T, logK=p.logK, K=p.K, P_atm=None)
            )
        return fixed

    @staticmethod
    def _logk_from_cells(cells: list[str], T: Optional[float]) -> Optional[float]:
        # Stern carbonate tables reach log K ≲ −48 (e.g. Na2CO3 at 298.15 K).
        _LOGK_MIN, _LOGK_MAX = -80.0, 5.0
        try:
            logK = float(cells[-2].replace("−", "-").replace("+", ""))
        except ValueError:
            logK = None
            for c in reversed(cells[1:-1]):
                try:
                    v = float(c.replace("−", "-").replace("+", ""))
                except ValueError:
                    continue
                if _LOGK_MIN <= v <= _LOGK_MAX and (
                    T is None or abs(v - T) > 1e-6
                ):
                    logK = float(c.replace("−", "-"))
                    break
        if logK is None or not (_LOGK_MIN <= logK <= _LOGK_MAX):
            return None
        if T is not None and abs(logK - T) < 1e-6:
            return None
        return logK

    @staticmethod
    def _rows_sulfate_total(rows: list[list[str]]) -> list[EquilibriumPoint]:
        points: list[EquilibriumPoint] = []
        for cells in rows:
            if len(cells) < 2:
                continue
            try:
                T = float(cells[0].strip("() "))
            except ValueError:
                continue
            if T < 200 or T > 2500:
                continue
            P = OcrBlockParser._parse_sci(cells[-1])
            if P is None or P <= 0 or not math.isfinite(P):
                continue
            points.append(
                EquilibriumPoint(T_K=T, logK=math.log10(P), K=P, P_atm=P)
            )
        points.sort(key=lambda p: p.T_K)
        return points
