#!/usr/bin/env python3
"""Build full NSRDS-21 dataset from Surya OCR dumps.

Refs:
  [74] NSRDS21

Outputs:
  shared/processed/nsrds21/dataset/manifest.json
  shared/processed/nsrds21/dataset/chapters/             — Contents narrative
  shared/processed/nsrds21/dataset/chapters.json
  shared/processed/nsrds21/dataset/reactions/<id>.json  — full data-sheet fields
  shared/processed/nsrds21/nsrds21-arrhenius.json       — preferred A/E subset for Td
  tmp/reports/python/nsrds21/build/report.json

OCR page dumps remain under tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21/ (no dataset/pages/).
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from nsrds21.build_dataset import Nsrds21DatasetBuilder
from nsrds21.paths import default_ocr_dir, default_processed_dir, default_report_dir


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report-dir", type=Path, default=default_report_dir(root))
    parser.add_argument("--processed-dir", type=Path, default=default_processed_dir(root))
    args = parser.parse_args(argv)

    ocr_dir = default_ocr_dir(root)
    if not ocr_dir.is_dir():
        print(f"OCR dir missing: {ocr_dir} (run make nsrds21-ocr first)", file=sys.stderr)
        return 1

    builder = Nsrds21DatasetBuilder(ocr_dir=ocr_dir, processed_dir=args.processed_dir)
    report = builder.build()
    build_dir = args.report_dir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)
    out = {
        "ocrPages": report.ocr_pages,
        "chapters": report.chapters,
        "sheets": report.sheets,
        "sheetsWithPreferredArrhenius": report.sheets_with_preferred_arrhenius,
        "errors": report.errors,
        "dataset": str(args.processed_dir / "dataset"),
        "arrhenius": str(args.processed_dir / "nsrds21-arrhenius.json"),
    }
    (build_dir / "report.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out, indent=2))
    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
