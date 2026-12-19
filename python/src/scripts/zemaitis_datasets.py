#!/usr/bin/env python3
"""Write the Zemaitis formula list and promote the parameter-table datasets.

Examples::

  make heat-treatment-zemaitis-datasets
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

from heat_treatment_data.paths import ocr_report_dir, repo_root, solution_source_dir
from heat_treatment_data.solution_compound_files import SolutionCompoundFiles
from heat_treatment_data.zemaitis_parameter_tables import ZemaitisParameterTables
from heat_treatment_ocr.zemaitis_formula_list import ZemaitisFormulaList

_JOB = "zemaitis-1986"


def promote(directory: Path, docs: list[dict]) -> int:
    """Replace ``shared/processed/solution/zemaitis1986/<compound>.json``."""
    return SolutionCompoundFiles.write(directory, docs, "Zemaitis1986")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ocr-dir", type=Path, default=None)
    parser.add_argument("--processed", type=Path, default=None)
    args = parser.parse_args(argv)
    root = repo_root()
    ocr_dir = args.ocr_dir or (ocr_report_dir(root) / _JOB / "ocr")
    if not ocr_dir.is_dir():
        print(f"missing OCR directory: {ocr_dir}", file=sys.stderr)
        return 1
    paths = ZemaitisFormulaList.write(ocr_dir)
    written = json.loads(paths["json"].read_text(encoding="utf-8"))
    docs = ZemaitisParameterTables.parse_dir(ocr_dir)
    processed = args.processed or solution_source_dir("zemaitis1986", root)
    count = promote(processed, docs)
    counts = Counter(doc["property"] for doc in docs)
    print(f"formulas json={paths['json']}", flush=True)
    print(f"formulas md={paths['markdown']}", flush=True)
    print(f"compounds={count} → {processed}", flush=True)
    for prop, n in sorted(counts.items()):
        print(f"  {prop} {n}", flush=True)
    print(
        f"formulas={written['formulaCount']} numbered={written['numberedCount']}",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
