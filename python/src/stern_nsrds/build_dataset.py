"""Build Stern NSRDS-7/30 processed datasets from Surya OCR dumps.

Writes every recoverable salt section field plus stern-equilibrium.json for Td.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import hashlib
import json
import re
import shutil
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from stern_nsrds.equilibrium_interpolate import EquilibriumInterpolate
from stern_nsrds.parse_chapters import SternChapterParser
from stern_nsrds.parse_ocr_blocks import OcrBlockParser
from stern_nsrds.parse_salt_sections import SaltSectionParser
from stern_nsrds.paths import pdf_name, printed_to_pdf_offset, ref_key
from stern_nsrds.stern_equations import SternEquations
from references import RefKey

# Stern “noticeable” scale — see NSRDS-30 Cs₂CO₃ (~2.6×10⁻³ atm near 880 K).
STERN_NOTICEABLE_P_ATM = 1.0e-3
P_1ATM = 1.0
_SALT_ID_MAX = 180


@dataclass
class BuildReport:
    ocr_pages: int = 0
    compounds: int = 0
    chapters: int = 0
    equilibrium_rows: int = 0
    errors: list[str] = field(default_factory=list)


class SternDatasetBuilder:
    """Assemble ``shared/processed/stern-nsrds{7,30}/dataset/`` + equilibrium export."""

    def __init__(
        self,
        *,
        source: str,
        ocr_dir: Path,
        processed_dir: Path,
    ) -> None:
        self.source = source
        self.ocr_dir = ocr_dir
        self.processed_dir = processed_dir
        self.dataset_dir = processed_dir / "dataset"
        self.compounds_dir = self.dataset_dir / "compounds"
        self.chapters_dir = self.dataset_dir / "chapters"
        self.offset = printed_to_pdf_offset(source)
        self.ref = ref_key(source)

    def build(self) -> BuildReport:
        report = BuildReport()
        if self.dataset_dir.is_dir():
            shutil.rmtree(self.dataset_dir)
        self.dataset_dir.mkdir(parents=True, exist_ok=True)
        self.compounds_dir.mkdir(parents=True, exist_ok=True)
        self.chapters_dir.mkdir(parents=True, exist_ok=True)

        page_files = sorted(
            p
            for p in self.ocr_dir.glob("page-*.txt")
            if ".pdftotext." not in p.name
        )
        report.ocr_pages = len(page_files)

        pages: list[tuple[int, str]] = []
        for path in page_files:
            try:
                pdf_page = int(path.stem.split("-")[1])
            except (IndexError, ValueError) as exc:
                report.errors.append(f"{path.name}\t{exc}")
                continue
            text = path.read_text(encoding="utf-8")
            pages.append((pdf_page, text))

        # Prefer Surya HTML blocks (correct full-width table order + two-column band).
        # Fall back to linearized page-NNNN.txt when .ocr.json is missing.
        ocr_json_pages = sorted(
            {
                n
                for p in self.ocr_dir.glob("page-*.ocr.json")
                if (n := OcrBlockParser.pdf_page_from_name(p.name)) is not None
            }
        )
        if ocr_json_pages:
            sections = OcrBlockParser.sections_from_ocr_dir(
                self.ocr_dir,
                source=self.source,
                printed_offset=self.offset,
                pdf_pages=ocr_json_pages,
            )
        else:
            sections = SaltSectionParser.sections_from_page_texts(
                pages,
                printed_offset=self.offset,
                source=self.source,
            )
            # NSRDS-7 two-column: Poppler can still supply Total-P when HTML tables fail
            if self.source == "7":
                element_names = [s.name for s in sections]
                all_pdt = [
                    path.read_text(encoding="utf-8")
                    for path in sorted(self.ocr_dir.glob("page-*.pdftotext.txt"))
                ]
                combined_pdt = "\n".join(all_pdt)
                for idx, section in enumerate(sections):
                    if section.table or not combined_pdt.strip():
                        continue
                    scoped = self._scope_element_text(
                        combined_pdt,
                        section.name,
                        element_names[idx + 1]
                        if idx + 1 < len(element_names)
                        else None,
                    )
                    if not scoped.strip():
                        continue
                    SaltSectionParser.enrich_table_from_text(
                        section,
                        source=self.source,
                        table_text=scoped,
                        table_source="pdftotext-scoped",
                    )
        report.compounds = len(sections)

        # Narrative / end-matter chapters (Contents) with chapter equations
        chapter_docs = SternChapterParser.build(
            source=self.source,
            ocr_dir=self.ocr_dir,
            chapters_dir=self.chapters_dir,
        )
        report.chapters = len(chapter_docs)

        # Density-side equations (liquid d(T) fits + braced α systems) in page order
        equations = SternEquations.extract_from_ocr_dir(
            self.ocr_dir,
            printed_offset=self.offset,
        )
        SternEquations.attach_to_sections(sections, equations)

        used_ids: set[str] = set()
        equilibrium: list[dict[str, Any]] = []
        ref_enum = (
            RefKey.SternNSRDS7.value
            if self.source == "7"
            else RefKey.SternNSRDS30.value
        )

        for section in sections:
            self._maybe_fix_formula_from_table(section)
            section.salt_id = self._unique_compound_id(
                section.salt_id, section.pdf_pages, used_ids
            )
            out = self.compounds_dir / f"{section.salt_id}.json"
            payload = section.to_dict()
            payload["ref"] = ref_enum
            payload["source"] = f"NSRDS-NBS {self.source}"
            self._to_printed_pages(payload, offset=self.offset)
            out.write_text(
                json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )

            if not section.table:
                continue
            # Gas dissociation tables are not salt Td sources at P*
            if getattr(section, "kind", None) == "gas":
                continue
            T_star = EquilibriumInterpolate.temperature_K_at_P(
                section.table,
                P_atm=STERN_NOTICEABLE_P_ATM,
            )
            T_1atm = EquilibriumInterpolate.temperature_K_at_P(
                section.table,
                P_atm=P_1ATM,
            )
            if T_star is None and T_1atm is None:
                continue
            report.equilibrium_rows += 1
            equilibrium.append(
                {
                    "compoundId": section.salt_id,
                    "saltId": section.salt_id,  # legacy alias
                    "formula": section.formula,
                    "name": section.name,
                    "reaction": section.reaction,
                    "gas": section.gas,
                    "K_equals": section.K_equals,
                    "P_star_atm": STERN_NOTICEABLE_P_ATM,
                    "T_K": T_star,
                    "T_1atm_K": T_1atm,
                    "table": [asdict_point(p) for p in section.table],
                    "page": (
                        section.printed_pages[0]
                        if section.printed_pages
                        else None
                    ),
                    "ref": ref_enum,
                    "cas": None,
                }
            )

        manifest = {
            "ref": ref_enum,
            "source": f"NSRDS-NBS {self.source}",
            "ocrPages": report.ocr_pages,
            "compounds": report.compounds,
            "chapters": report.chapters,
            "equilibriumRows": report.equilibrium_rows,
            "printedToPdfOffset": self.offset,
            "P_star_atm": STERN_NOTICEABLE_P_ATM,
        }
        (self.dataset_dir / "manifest.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

        equations_doc = {
            "$comment": (
                "Stern density-side equations in PDF page order. "
                "liquid_density_fit = d(T) for melts; "
                "thermal_expansion_system = braced α(T) for solids "
                "(CaCO3/FeCO3/MgCO3 intervals and optic-axis orientations)."
            ),
            "ref": ref_enum,
            "count": len(equations),
            "equations": equations,
        }
        # Drop bulky html from the catalogue file for readability
        slim = []
        for e in equations:
            item = {k: v for k, v in e.items() if k != "html"}
            slim.append(item)
        equations_doc["equations"] = slim
        (self.dataset_dir / "equations.json").write_text(
            json.dumps(equations_doc, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

        eq_path = self.processed_dir / "stern-equilibrium.json"
        eq_doc = {
            "$comment": (
                "Equilibrium Td from Stern tabulated K(T)/P(T) at P*=1e-3 atm "
                "(noticeable scale) and optional 1 atm. Do not invent missing rows."
            ),
            "ref": ref_enum,
            "P_star_atm": STERN_NOTICEABLE_P_ATM,
            "sourcePdf": f"tmp/sources/chemical-kinetics/salt-decomposition/{pdf_name(self.source)}",
            "entries": equilibrium,
        }
        eq_path.write_text(
            json.dumps(eq_doc, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        return report

    @staticmethod
    def _maybe_fix_formula_from_table(section: Any) -> None:
        """If Surya parked the CaCO₃ calcite table under the wrong heading, relabel it.

        Fingerprint: first log K ≈ −22.85 (NSRDS-30 calcite 298.15 K row).
        """
        if not section.table:
            return
        first = section.table[0]
        # Gas free-energy rows are plain dicts (no logK attribute).
        if isinstance(first, dict):
            return
        if first.logK is None:
            return
        if abs(first.logK - (-22.850)) < 0.05 and abs(first.T_K - 298.15) < 1.0:
            section.formula = "CaCO3"
            section.name = "Calcium carbonate (calcite)"
            section.reaction = "CaCO3(s) = CaO(s) + CO2(g)"
            section.gas = "CO2"
            section.K_equals = "P_CO2"
            section.salt_id = "calcium-carbonate-calcite"
            return
        # OCR often misreads the heading as CaCO2; reaction math still has CaCO₃.
        raw = section.raw_text or ""
        if section.formula in {"CaCO2", "CaCO"} or "CaCO2" in (section.name or ""):
            if re.search(r"CaCO\s*[}_\}}]*\s*3", raw) or "calcite" in (
                section.name or ""
            ).casefold():
                section.formula = "CaCO3"
                if "CaCO2" in (section.name or ""):
                    section.name = section.name.replace("CaCO2", "CaCO3")
        # Strip lingering TeX from names/formulas produced by OCR math blocks.
        if section.name and "\\text" in section.name:
            section.name = re.sub(r"\\text\{([^}]*)\}", r"\1", section.name)
            section.name = re.sub(r"\\[a-zA-Z]+|[{}_]", "", section.name)
            section.name = re.sub(r"\s+", " ", section.name).strip()
        if section.formula and "text" in section.formula.casefold():
            section.formula = re.sub(r"[^A-Za-z0-9]", "", section.formula)
            section.formula = section.formula.replace("text", "")
        # Copper NSRDS-7: incidental Cu2SO4 mention; tables are CuSO4.
        if section.formula == "Cu2SO4" and re.search(
            r"Decomposition\s+of\s+CuSO4",
            raw,
            re.IGNORECASE,
        ):
            section.formula = "CuSO4"
            section.reaction = (
                "CuSO4(s) = MO(s) + SO2(g) + 1/2 O2(g) "
                "(and SO3 channel; Stern NSRDS-7)"
            )
            section.salt_id = "copper-cuso4"

    @staticmethod
    def _scope_element_text(
        text: str,
        name: str,
        next_name: str | None,
    ) -> str:
        """Slice Poppler text from this element heading to the next.

        Stern often sets two element titles on one line (two-column layout), so
        headings are matched as a line-leading word, not a sole-line title.
        Returns empty string when the heading is absent (never the whole file).
        """
        pattern = re.compile(
            rf"(?m)^\s*{re.escape(name)}\b",
            re.IGNORECASE,
        )
        match = pattern.search(text)
        if not match:
            return ""
        start = match.start()
        if next_name:
            nxt = re.compile(
                rf"(?m)^\s*{re.escape(next_name)}\b",
                re.IGNORECASE,
            )
            end_m = nxt.search(text, match.end())
            if end_m:
                return text[start : end_m.start()]
        return text[start:]

    @staticmethod
    def _to_printed_pages(payload: dict[str, Any], *, offset: int) -> None:
        """Rewrite nested ``pdf_page`` keys to printed pages; drop PDF-only fields."""
        payload.pop("pdf_pages", None)

        def convert(obj: Any) -> None:
            if isinstance(obj, dict):
                if "pdf_page" in obj:
                    pdf = obj.pop("pdf_page")
                    if isinstance(pdf, int) and pdf > offset:
                        obj.setdefault("printed_page", pdf - offset)
                    elif "printed_page" not in obj:
                        obj["printed_page"] = None
                for value in obj.values():
                    convert(value)
            elif isinstance(obj, list):
                for item in obj:
                    convert(item)

        convert(payload)

    @staticmethod
    def _unique_compound_id(
        base: str,
        pdf_pages: list[int],
        used_ids: set[str],
    ) -> str:
        page = pdf_pages[0] if pdf_pages else 0
        candidate = f"{base}-p{page:04d}"
        if len(candidate) > _SALT_ID_MAX:
            digest = hashlib.sha1(base.encode("utf-8")).hexdigest()[:12]
            candidate = f"compound-p{page:04d}-{digest}"
        if candidate in used_ids:
            digest = hashlib.sha1(f"{base}|{page}|{len(used_ids)}".encode()).hexdigest()[:8]
            candidate = f"{candidate}-{digest}"[:_SALT_ID_MAX]
        used_ids.add(candidate)
        return candidate


def asdict_point(point: Any) -> dict[str, Any]:
    """Export Stern equilibrium row fields that exist in the source table.

    Carbonate free-energy tables have ``logK`` and ``K`` (with ``K = P_gas``);
    they do not have a separate ``P_atm`` column. Sulfate Total-P tables set
    ``P_atm`` when that column is actually printed.
    """
    out: dict[str, Any] = {
        "T_K": point.T_K,
        "logK": point.logK,
        "K": point.K,
    }
    if point.P_atm is not None:
        out["P_atm"] = point.P_atm
    return out
