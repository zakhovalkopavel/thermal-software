#!/usr/bin/env python3
"""Surya-OCR one step of the solution handbook page map.

Examples::

  make heat-treatment-solution-ocr STEP=coefficients BACKEND=modal
  make heat-treatment-solution-ocr STEP=coefficients PAGE=67 BACKEND=modal
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_ocr.solution_page_ocr import SolutionPageOcr


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--step", required=True)
    parser.add_argument("--page-map", type=Path, default=None)
    parser.add_argument("--page", type=int, action="append", default=[])
    parser.add_argument("--dpi", type=int, default=None)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)
    page_map = args.page_map or SolutionPageOcr.page_map_path()
    try:
        return SolutionPageOcr.run(
            page_map=page_map,
            step=args.step,
            override=args.page,
            dpi=args.dpi,
            force=args.force,
            quant=args.quant,
        )
    except (FileNotFoundError, ValueError) as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
