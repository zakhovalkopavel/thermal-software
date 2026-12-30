#!/usr/bin/env python3
"""Extract every water-salt draft that still has no curves.

Skips systems that already have liquidus points or calibrated axes. A
pending system with no binary config gets one from the plate frame and
the printed axis labels, then extract runs.

Usage
-----
  make apd-extract-batch

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from aqueous_phase_diagrams.aqueous_extract_ready import AqueousExtractReady
from aqueous_phase_diagrams.handbook_file_rename import HandbookFileRename
from phase_diagrams.cli.main import main as extract_main

_DATASET = Path("/app/shared/processed/aqueous-phase-diagrams")
_WORK = Path("/app/reports/heat-treatment/aqueous-diagrams")
_CROPS = Path("/app/tmp/sources/solutions/phase-diagrams/handbook-crops")
_INDEX = Path("/app/reports/heat-treatment/a3-solubility-handbook/figure-index.json")


def main(argv: list[str] | None = None) -> int:
    args = _parser().parse_args(argv)
    HandbookFileRename(crop_dir=args.crops, work_dir=args.work, dataset_dir=args.dataset).run()

    def extract(system_id: str) -> int:
        return extract_main(
            [
                "--dataset",
                str(args.dataset),
                "--work-dir",
                str(args.work),
                "extract",
                system_id,
            ]
        )

    result = AqueousExtractReady(
        crop_dir=args.crops,
        work_dir=args.work,
        dataset_dir=args.dataset,
        index_path=_INDEX,
    ).run_pending(extract)
    print(json.dumps(result, ensure_ascii=False))
    if result["failed"] or result["missingConfig"]:
        return 1
    return 0


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=_DATASET)
    parser.add_argument("--work", type=Path, default=_WORK)
    parser.add_argument("--crops", type=Path, default=_CROPS)
    return parser


if __name__ == "__main__":
    raise SystemExit(main())
