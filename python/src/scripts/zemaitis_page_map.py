#!/usr/bin/env python3
"""Locate Zemaitis handbook pages that hold formulas and the tables they use.

pdftotext orientation only. Writes a page map under the heat-treatment report
tree. Coefficients are not stored; Surya OCR of ``ocrPages`` is the next step.

Examples::

  make heat-treatment-zemaitis-pages
  python src/scripts/zemaitis_page_map.py --pdf /path/to/handbook.pdf
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Map Zemaitis formula pages to their data tables (pdftotext)",
    )
    parser.add_argument(
        "--pdf",
        type=Path,
        default=None,
        help="Handbook PDF (default: the Zemaitis file in tmp/sources)",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=None,
        help="Report directory (default: tmp/reports/.../zemaitis-1986)",
    )
    args = parser.parse_args(argv)
    pdf = args.pdf or ZemaitisPageSurvey.default_pdf()
    if not pdf.is_file():
        print(f"missing pdf: {pdf}", file=sys.stderr)
        return 1
    report = ZemaitisPageSurvey.survey_pdf(pdf)
    dest = args.out or ZemaitisPageSurvey.default_dest()
    paths = ZemaitisPageSurvey.write_report(report, dest)
    print(
        f"pages={report['pageCount']} pairs={len(report['pairs'])} "
        f"ocrPages={len(report['ocrPages'])}",
        flush=True,
    )
    print(f"json={paths['json']}", flush=True)
    print(f"markdown={paths['markdown']}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
