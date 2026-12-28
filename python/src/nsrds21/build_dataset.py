"""Build the full NSRDS-21 processed dataset from Surya OCR dumps.

Writes narrative chapters, reaction data sheets, and the Arrhenius subset for
Td. Does not invent preferred Arrhenius values — only OCR-parsed preferred
rows. OCR page dumps stay under
``tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/`` (no ``dataset/pages/``).

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import hashlib
import json
import shutil
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from nsrds21.benson_indexes import BensonIndexes
from nsrds21.page_selections import PRINTED_TO_PDF_OFFSET
from nsrds21.parse_chapters import ChapterParser
from nsrds21.parse_data_sheets import DataSheetParser
from references import RefKey

# Keep reaction JSON names well under typical NAME_MAX (255).
_REACTION_ID_MAX = 180


@dataclass
class BuildReport:
    ocr_pages: int = 0
    sheets: int = 0
    chapters: int = 0
    sheets_with_preferred_arrhenius: int = 0
    errors: list[str] = field(default_factory=list)


class Nsrds21DatasetBuilder:
    """Assemble ``shared/processed/nsrds21/dataset/`` + Arrhenius export."""

    def __init__(
        self,
        *,
        ocr_dir: Path,
        processed_dir: Path,
    ) -> None:
        self.ocr_dir = ocr_dir
        self.processed_dir = processed_dir
        self.dataset_dir = processed_dir / "dataset"
        self.reactions_dir = self.dataset_dir / "reactions"
        self.chapters_dir = self.dataset_dir / "chapters"

    def build(self) -> BuildReport:
        report = BuildReport()
        # Fresh tree each build — avoid stale reaction JSON from prior OCR subsets
        if self.dataset_dir.is_dir():
            shutil.rmtree(self.dataset_dir)
        self.dataset_dir.mkdir(parents=True, exist_ok=True)
        self.reactions_dir.mkdir(parents=True, exist_ok=True)
        self.chapters_dir.mkdir(parents=True, exist_ok=True)

        page_files = sorted(self.ocr_dir.glob("page-*.txt"))
        # Prefer Surya product; ignore *.pdftotext.txt
        page_files = [p for p in page_files if ".pdftotext." not in p.name]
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

        chapter_docs = ChapterParser.build(
            ocr_dir=self.ocr_dir,
            chapters_dir=self.chapters_dir,
        )
        report.chapters = len(chapter_docs)

        sheets = DataSheetParser.sheets_from_page_texts(
            pages,
            printed_offset=PRINTED_TO_PDF_OFFSET,
        )
        report.sheets = len(sheets)

        arrhenius_entries: list[dict[str, Any]] = []
        used_ids: set[str] = set()
        for sheet in sheets:
            sheet.reaction_id = self._unique_reaction_id(sheet, used_ids)
            out = self.reactions_dir / f"{sheet.reaction_id}.json"
            payload = sheet.to_dict()
            payload["ref"] = RefKey.NSRDS21.value
            self._to_printed_pages(payload)
            # Source-wide: Benson centers indexed (C_B), never flattened CB.
            payload = BensonIndexes.normalize_tree(payload)
            out.write_text(
                json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
            if (
                sheet.preferred_log10_A_s is not None
                and sheet.preferred_E_kcal_mol is not None
            ):
                report.sheets_with_preferred_arrhenius += 1
                arrhenius_entries.append(
                    {
                        "reactionId": sheet.reaction_id,
                        "name": sheet.title,
                        "log10A_s": sheet.preferred_log10_A_s,
                        "E_kcal_mol": sheet.preferred_E_kcal_mol,
                        "page": (
                            sheet.printed_pages[0]
                            if sheet.printed_pages
                            else None
                        ),
                        "formula": None,
                        "cas": None,
                        "compoundId": None,
                        "smiles": None,
                    }
                )

        manifest = {
            "ref": RefKey.NSRDS21.value,
            "ocrPages": report.ocr_pages,
            "chapters": report.chapters,
            "reactionSheets": report.sheets,
            "preferredArrheniusRows": report.sheets_with_preferred_arrhenius,
            "printedToPdfOffset": PRINTED_TO_PDF_OFFSET,
        }
        (self.dataset_dir / "manifest.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )

        arrhenius_path = self.processed_dir / "nsrds21-arrhenius.json"
        arrhenius_doc = {
            "$comment": (
                "Preferred Arrhenius parameters extracted from NSRDS-21 data sheets "
                "(Surya OCR → dataset build). Do not hand-edit invented coefficients."
            ),
            "ref": RefKey.NSRDS21.value,
            "sourcePdf": (
                "tmp/sources/chemical-kinetics/gas-phase-reactions/"
                "Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf"
            ),
            "entries": arrhenius_entries,
        }
        arrhenius_path.write_text(
            json.dumps(arrhenius_doc, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        return report

    @staticmethod
    def _to_printed_pages(payload: dict[str, Any]) -> None:
        """Drop PDF-only fields from processed reaction JSON."""
        payload.pop("pdf_pages", None)

    @staticmethod
    def _unique_reaction_id(sheet: Any, used_ids: set[str]) -> str:
        page = sheet.pdf_pages[0] if sheet.pdf_pages else 0
        page_tag = f"p{page:04d}"
        base = sheet.reaction_id or "reaction"
        candidate = f"{base}-{page_tag}"
        if len(candidate) > _REACTION_ID_MAX:
            digest = hashlib.sha1(sheet.title.encode("utf-8")).hexdigest()[:12]
            candidate = f"reaction-{page_tag}-{digest}"
        if candidate in used_ids:
            digest = hashlib.sha1(
                f"{sheet.title}|{page}|{len(used_ids)}".encode("utf-8")
            ).hexdigest()[:8]
            candidate = f"{candidate}-{digest}"[:_REACTION_ID_MAX]
        used_ids.add(candidate)
        return candidate
