"""
heat_treatment_ocr.zemaitis_page_ocr — Surya OCR of the mapped handbook pages.

Reads ``ocrPages`` from the Zemaitis page map and builds the ``page-ocr``
command used by the other heat-treatment jobs. ``Zemaitis1986`` on that
command is a dump label, not a literature key. Coefficients are not stored.

Refs:
  docs/scripts/OCR_POLICY.md
  docs/scripts/heat-treatment/ZEMAITIS_PAGE_MAP.md
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey


class ZemaitisPageOcr:
    """Run Surya on the formula and data pages named by the page map."""

    SOURCE_ID = "zemaitis-1986"
    REF_LABEL = "Zemaitis1986"

    @staticmethod
    def page_map_path(root: Path | None = None) -> Path:
        """JSON written by ``make heat-treatment-zemaitis-pages``."""
        return ZemaitisPageSurvey.default_dest(root) / "page-map.json"

    @staticmethod
    def load_pages(page_map: Path) -> list[int]:
        """PDF page numbers the map marked for Surya, in ascending order."""
        if not page_map.is_file():
            raise FileNotFoundError(
                f"missing page map: {page_map}. Run make heat-treatment-zemaitis-pages first."
            )
        payload = json.loads(page_map.read_text(encoding="utf-8"))
        raw = payload.get("ocrPages") if isinstance(payload, dict) else None
        if not isinstance(raw, list) or not raw:
            raise ValueError(f"{page_map} has no ocrPages")
        pages: list[int] = []
        for item in raw:
            if isinstance(item, bool) or not isinstance(item, int) or item < 1:
                raise ValueError(f"ocrPages entry is not a PDF page: {item!r}")
            pages.append(item)
        return sorted(set(pages))

    @staticmethod
    def resolve_pages(mapped: list[int], override: list[int]) -> list[int]:
        """Use ``override`` when set; every override page must be on the map."""
        if not override:
            return list(mapped)
        chosen = sorted(set(override))
        allowed = set(mapped)
        unknown = [page for page in chosen if page not in allowed]
        if unknown:
            raise ValueError(
                f"pages not on the Zemaitis map: {unknown}. The map lists {len(mapped)} pages."
            )
        return chosen

    @staticmethod
    def ocr_script() -> Path:
        """Shared heat-treatment dumper (``page-NNNN.txt`` via page-ocr)."""
        return Path(__file__).resolve().parent.parent / "scripts" / "heat_treatment_page_ocr.py"

    @staticmethod
    def command(
        *,
        python: str,
        source: Path,
        report_dir: Path,
        pages: list[int],
        dpi: int | None = None,
        force: bool = False,
        quant: str | None = None,
        ocr_dirname: str = "OCR",
    ) -> list[str]:
        """Argument vector for one Surya run. ``pages`` is the set to OCR now."""
        cmd = [
            python,
            str(ZemaitisPageOcr.ocr_script()),
            "--source",
            str(source),
            "--report-dir",
            str(report_dir),
            "--ocr-dirname",
            ocr_dirname,
            "--source-id",
            ZemaitisPageOcr.SOURCE_ID,
            "--ref",
            ZemaitisPageOcr.REF_LABEL,
        ]
        for page in pages:
            cmd.extend(["--page", str(page)])
        if dpi is not None:
            cmd.extend(["--dpi", str(dpi)])
        if force:
            cmd.append("--force")
        if quant:
            cmd.extend(["--quant", quant])
        return cmd

    @staticmethod
    def write_selection(report_dir: Path, source: Path, mapped_pages: list[int]) -> Path:
        """Record the full map. A one-page smoke must not replace that list."""
        report_dir.mkdir(parents=True, exist_ok=True)
        path = report_dir / "page-selections.json"
        path.write_text(
            json.dumps(
                {
                    "sourceId": ZemaitisPageOcr.SOURCE_ID,
                    "ref": ZemaitisPageOcr.REF_LABEL,
                    "source": str(source),
                    "images": [],
                    "pdfPages": mapped_pages,
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
        return path

    @staticmethod
    def run(
        *,
        source: Path,
        report_dir: Path,
        pages: list[int],
        mapped_pages: list[int],
        dpi: int | None = None,
        force: bool = False,
        quant: str | None = None,
        ocr_dirname: str = "OCR",
    ) -> int:
        """Write the page selection, then OCR ``pages``."""
        dump_dir = report_dir / ocr_dirname
        ZemaitisPageOcr.write_selection(dump_dir, source, mapped_pages)
        cmd = ZemaitisPageOcr.command(
            python=sys.executable,
            source=source,
            report_dir=report_dir,
            pages=pages,
            dpi=dpi,
            force=force,
            quant=quant,
            ocr_dirname=ocr_dirname,
        )
        print(
            f"pages={len(pages)} mapped={len(mapped_pages)} source={source} report={report_dir}",
            flush=True,
        )
        return int(subprocess.call(cmd))
