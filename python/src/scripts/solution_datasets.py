#!/usr/bin/env python3
"""Build solution datasets from Surya dumps for one page-map step.

A missing ``page-NNNN.txt`` stops the build. Tesseract text is not read.

Examples::

  make heat-treatment-solution-datasets STEP=coefficients
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_data.paths import repo_root
from heat_treatment_data.solution_dataset_build import SolutionDatasetBuild
from heat_treatment_ocr.solution_page_ocr import SolutionPageOcr


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--step", required=True)
    parser.add_argument("--page-map", type=Path, default=None)
    parser.add_argument("--processed", type=Path, default=None)
    args = parser.parse_args(argv)
    if args.step not in SolutionPageOcr.STEPS:
        print(f"unknown step {args.step}", file=sys.stderr)
        return 1
    page_map = args.page_map or SolutionPageOcr.page_map_path()
    if not page_map.is_file():
        print(f"missing page map: {page_map}. Run make heat-treatment-solution-pages first.", file=sys.stderr)
        return 1
    solution_dir = args.processed or (repo_root() / "shared" / "processed" / "solution")
    return SolutionDatasetBuild.build(page_map, args.step, solution_dir)


if __name__ == "__main__":
    sys.exit(main())
