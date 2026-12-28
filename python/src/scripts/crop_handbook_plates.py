#!/usr/bin/env python3
"""Crop Kirgintsev handbook water-salt plates and list them for review.

Writes plate PNGs, Water–salt review drafts, and crop sources.
Existing reviewed drafts are left in place. Curve extract is not run.

Usage
-----
  make apd-crop
  make apd-crop SYSTEM=LiCl-H2O
  make apd-crop FORCE=1

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from aqueous_phase_diagrams.handbook_crop_writer import HandbookCropWriter
from aqueous_phase_diagrams.handbook_file_rename import HandbookFileRename

_INDEX = Path("/app/reports/heat-treatment/a3-solubility-handbook/figure-index.json")
_OCR = Path("/app/tmp/sources/solutions/phase-diagrams/OCR/solubility-handbook")
_DJVU = Path(
    "/app/tmp/sources/solutions/phase-diagrams/"
    "Растворимость неорганических веществ (Киргинцев, Трушникова, Лаврентьева 1972).djvu"
)
_CROPS = Path("/app/tmp/sources/solutions/phase-diagrams/handbook-crops")
_WORK = Path("/app/reports/heat-treatment/aqueous-diagrams")
_DATASET = Path("/app/shared/processed/aqueous-phase-diagrams")


def main(argv: list[str] | None = None) -> int:
    args = _parser().parse_args(argv)
    if not args.locate_only and not args.djvu.is_file():
        print(f"handbook DjVu not found: {args.djvu}", file=sys.stderr)
        return 2
    if not args.index.is_file():
        print(f"figure index not found: {args.index}", file=sys.stderr)
        return 2
    if not args.locate_only:
        HandbookFileRename(
            crop_dir=args.crops,
            work_dir=args.work,
            dataset_dir=args.dataset,
        ).run()
    result = HandbookCropWriter(
        index_path=args.index,
        ocr_dir=args.ocr,
        djvu=args.djvu,
        crop_dir=args.crops,
        work_dir=args.work,
        dataset_dir=args.dataset,
    ).run(system=args.system, force=args.force, locate_only=args.locate_only)
    print(json.dumps({"systems": result["systems"]}, ensure_ascii=False))
    if args.locate_only:
        for row in result["rows"]:
            pages = ", ".join(
                f"Fig. {item['figure']} p. {item['platePage']}" for item in row["plates"]
            )
            print(f"{row['id']}: {pages}")
    return 0


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", type=Path, default=_INDEX)
    parser.add_argument("--ocr", type=Path, default=_OCR)
    parser.add_argument("--djvu", type=Path, default=_DJVU)
    parser.add_argument("--crops", type=Path, default=_CROPS)
    parser.add_argument("--work", type=Path, default=_WORK)
    parser.add_argument("--dataset", type=Path, default=_DATASET)
    parser.add_argument("--system", help="one system name, e.g. LiCl-H2O")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--locate-only", action="store_true")
    return parser


if __name__ == "__main__":
    raise SystemExit(main())
