#!/usr/bin/env python3
"""
apply_pubchem_decomposition_temperatures.py — Algorithm 1: PubChem Td → compound-data.

Reads ``tmp/sources/physical-properties/pubchem/decomposition-temperatures.json``
(from ``make pubchem-decomposition-check``) and writes
``properties.decompositionTemperature`` (value [K] + PubChem ``texts`` as
``citation``) onto matching catalogue compounds. Updates ``index.json``
property/ref lists.

Experimental Td hard-caps phase windows. Does not touch
``estimatedDecompositionTemperature``.

Usage
-----
  make compound-data-pubchem-decomposition-apply
  make compound-data-pubchem-decomposition-apply PUBCHEM_TD_ARGS="--dry-run"
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


def _build_parser() -> argparse.ArgumentParser:
    from pubchem.constants.pubchem_td_apply import (
        DEFAULT_APPLY_REPORT_DIR,
        DEFAULT_COMPOUND_INDEX,
        DEFAULT_COMPOUND_ROOT,
        DEFAULT_PUBCHEM_TD_DATASET,
    )

    parser = argparse.ArgumentParser(
        description=(
            "Write PubChem experimental decompositionTemperature into compound-data JSON."
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument("--dataset", type=Path, default=Path(DEFAULT_PUBCHEM_TD_DATASET))
    parser.add_argument("--index", type=Path, default=Path(DEFAULT_COMPOUND_INDEX))
    parser.add_argument("--compound-root", type=Path, default=Path(DEFAULT_COMPOUND_ROOT))
    parser.add_argument("--report-dir", type=Path, default=Path(DEFAULT_APPLY_REPORT_DIR))
    parser.add_argument(
        "--clear-ids",
        type=Path,
        default=None,
        help="JSON list or {ids:[…]} of compoundIds whose pubchemDecomposition rows should be removed",
    )
    parser.add_argument("--dry-run", action="store_true")
    return parser


def _load_clear_ids(path: Path | None) -> set[str]:
    if path is None or not path.is_file():
        return set()
    payload = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(payload, list):
        return {str(item) for item in payload}
    if isinstance(payload, dict):
        rows = payload.get("ids") or payload.get("compoundIds") or []
        return {str(item) for item in rows}
    return set()


def main(argv: list[str] | None = None) -> int:
    from pubchem.pubchem_td_dataset import PubchemTdDataset
    from pubchem.pubchem_td_writer import PubchemTdWriter

    args = _build_parser().parse_args(argv)
    if not args.dataset.is_file():
        logger.error("PubChem Td dataset missing: %s (run make pubchem-decomposition-check)", args.dataset)
        return 1
    if not args.index.is_file():
        logger.error("compound-data index missing: %s", args.index)
        return 1

    dataset = PubchemTdDataset(args.dataset)
    clear_ids = _load_clear_ids(args.clear_ids)
    logger.info(
        "PubChem Td entries: %s from %s (clear=%s)",
        len(dataset.entries),
        args.dataset,
        len(clear_ids),
    )
    writer = PubchemTdWriter(
        dataset=dataset,
        index_path=args.index,
        compound_root=args.compound_root,
        clear_compound_ids=clear_ids,
    )
    report = writer.run(dry_run=args.dry_run)
    args.report_dir.mkdir(parents=True, exist_ok=True)
    out = {
        "scanned": report.scanned,
        "written": report.written,
        "cleared": report.cleared,
        "skippedMissingCompound": report.skipped_missing_compound,
        "skippedUnchanged": report.skipped_unchanged,
        "errors": report.errors,
        "datasetEntries": len(dataset.entries),
        "clearIds": len(clear_ids),
        "dryRun": args.dry_run,
        "dataset": str(args.dataset),
    }
    report_path = args.report_dir / "pubchem-decomposition-apply-report.json"
    report_path.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    logger.info(
        "Done: scanned=%s written=%s cleared=%s missing=%s unchanged=%s errors=%s → %s",
        report.scanned,
        report.written,
        report.cleared,
        report.skipped_missing_compound,
        report.skipped_unchanged,
        len(report.errors),
        report_path,
    )
    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
