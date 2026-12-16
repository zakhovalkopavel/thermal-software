#!/usr/bin/env python3
"""Build an index of source formulas from heat-treatment draft OCR.

Draft OCR path (host):
  tmp/reports/python/heat-treatment/<job-id>/ocr/page-NNNN.{txt,ocr.json}

Examples::

  make heat-treatment-formula-report
  make heat-treatment-formula-report JOB=b1-kutateladze-1979
"""

from __future__ import annotations

import argparse
import json
import sys

from heat_treatment_ocr.paths import repo_root
from heat_treatment_ocr.source_formula_index import SourceFormulaIndex


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Index <math> formulas from heat-treatment draft OCR",
    )
    parser.add_argument(
        "--job",
        action="append",
        dest="jobs",
        default=[],
        help="Limit to one or more job ids (repeatable)",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Print JSON to stdout instead of writing report files",
    )
    args = parser.parse_args(argv)
    root = repo_root()
    job_ids = args.jobs or None
    if args.json_only:
        index = SourceFormulaIndex.scan_all(root, job_ids=job_ids)
        print(json.dumps(index, indent=2, ensure_ascii=False))
        return 0
    paths = SourceFormulaIndex.write_report(root, job_ids=job_ids)
    index = json.loads(paths["json"].read_text(encoding="utf-8"))
    print(
        f"formulas={index['formulaCount']} numbered={index['numberedCount']} "
        f"jobsWithOcr={index['jobsWithOcr']}",
        flush=True,
    )
    print(f"json={paths['json']}", flush=True)
    print(f"markdown={paths['markdown']}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
