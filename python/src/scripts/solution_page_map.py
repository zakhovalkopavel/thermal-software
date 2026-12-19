#!/usr/bin/env python3
"""Write the solution-handbook page map from the Tesseract drafts.

The map chooses Surya pages. It does not store coefficients.

Examples::

  make heat-treatment-solution-pages
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_ocr.solution_page_survey import SolutionPageSurvey


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drafts", type=Path, default=None, help="Tesseract draft root")
    parser.add_argument("--out", type=Path, default=None, help="Report directory")
    args = parser.parse_args(argv)
    drafts = args.drafts or SolutionPageSurvey.draft_root()
    try:
        report = SolutionPageSurvey.survey(drafts)
    except (FileNotFoundError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1
    paths = SolutionPageSurvey.write(args.out or SolutionPageSurvey.default_dest(), report)
    for step, sources in report["steps"].items():
        count = sum(len(source["ocrPages"]) for source in sources)
        print(f"{step}: {count} pages")
    print(f"json={paths['json']}")
    print(f"markdown={paths['markdown']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
