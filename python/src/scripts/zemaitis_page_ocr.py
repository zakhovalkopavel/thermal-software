#!/usr/bin/env python3
"""Surya-OCR the Zemaitis pages listed in the page map.

Reads ``ocrPages`` from the page-map JSON and calls the shared heat-treatment
page dumper. Existing ``page-NNNN.txt`` dumps are skipped unless ``--force``.

Examples::

  make heat-treatment-zemaitis-ocr
  make heat-treatment-zemaitis-ocr PAGE=204
  make heat-treatment-zemaitis-ocr BACKEND=modal FORCE=1
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_ocr.paths import ocr_write_target
from heat_treatment_ocr.zemaitis_page_ocr import ZemaitisPageOcr
from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Surya OCR of Zemaitis formula and data pages (page-ocr)",
    )
    parser.add_argument("--pdf", type=Path, default=None, help="Handbook PDF")
    parser.add_argument("--page-map", type=Path, default=None, help="page-map.json")
    parser.add_argument("--report-dir", type=Path, default=None, help="Dump directory")
    parser.add_argument("--page", type=int, action="append", default=[], help="Subset of ocrPages")
    parser.add_argument("--dpi", type=int, default=None)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)

    page_map = args.page_map or ZemaitisPageOcr.page_map_path()
    try:
        mapped = ZemaitisPageOcr.load_pages(page_map)
        pages = ZemaitisPageOcr.resolve_pages(mapped, args.page)
        source = args.pdf or ZemaitisPageSurvey.default_pdf()
    except (FileNotFoundError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    if not source.is_file():
        print(f"missing pdf: {source}", file=sys.stderr)
        return 1
    group, ocr_dirname = ocr_write_target("zemaitis-1986")
    report_dir = args.report_dir or group
    return ZemaitisPageOcr.run(
        source=source,
        report_dir=report_dir,
        pages=pages,
        mapped_pages=mapped,
        dpi=args.dpi,
        force=args.force,
        quant=args.quant,
        ocr_dirname=ocr_dirname,
    )


if __name__ == "__main__":
    sys.exit(main())
