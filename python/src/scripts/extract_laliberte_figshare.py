#!/usr/bin/env python3
"""Extract the Laliberté 2009 figshare workbooks into processed JSON.

One file per solute or mixture under ``shared/processed/solution/laliberte2009/``,
plus ``water.json`` and ``references.json``.

Refs:
  [98] Laliberte2009
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from heat_treatment_data.parse_laliberte_figshare import LaliberteFigshareDataset
from heat_treatment_data.paths import ocr_report_dir, repo_root, solution_source_dir

DEFAULT_SOURCE = Path("tmp/sources/solutions/laliberte-2009/laliberte dataset")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=None)
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args(argv)
    root = repo_root()
    source = args.source or (root / DEFAULT_SOURCE)
    if not source.is_dir():
        print(f"missing dataset: {source}", file=sys.stderr)
        return 1
    document = LaliberteFigshareDataset.from_directory(source)
    summary = LaliberteFigshareDataset.write(
        args.out or solution_source_dir("laliberte2009", root),
        document,
    )
    report = ocr_report_dir(root) / "laliberte-2009"
    report.mkdir(parents=True, exist_ok=True)
    warning_path = report / "warnings.txt"
    warning_path.write_text("\n".join(document["warnings"]) + ("\n" if document["warnings"] else ""), encoding="utf-8")
    summary["warningFile"] = str(warning_path)
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
