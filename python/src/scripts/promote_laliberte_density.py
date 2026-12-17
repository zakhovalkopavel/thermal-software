#!/usr/bin/env python3
"""Write one Laliberté–Cooper density dataset per solute.

Reads the text-layer report and writes one file per formula under
``shared/processed/solution/density/``. Calculated fit columns stay out.

Refs:
  [96] LaliberteCooper2004
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from heat_treatment_data.paths import ocr_report_dir, solution_density_dir
from heat_treatment_data.promote_laliberte_density import LaliberteDensityDataset

DEFAULT_REPORT = (
    "u2-laliberte-density/laliberte-cooper-2004-density.json"
)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, default=None)
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args(argv)

    report = args.report or (ocr_report_dir() / DEFAULT_REPORT)
    if not report.is_file():
        print(f"missing report: {report}", file=sys.stderr)
        return 1
    document = json.loads(report.read_text(encoding="utf-8"))
    summary = LaliberteDensityDataset.write(args.out or solution_density_dir(), document)
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
