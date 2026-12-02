#!/usr/bin/env python3
"""
estimate_decomposition_temperatures.py — Offline Algorithms 2 + 3 for compound-data.

Algorithm 2: NSRDS-21 preferred Arrhenius → isokinetic T at k*.
Algorithm 3: Stern NSRDS-7/30 equilibrium tables → T at P*=1e-3 atm.

Writes properties.estimatedDecompositionTemperature on matching catalogue compounds.
Experimental decompositionTemperature is never overwritten. Competing sourced
matches → lowest T.

Refs: [74] NSRDS21; [76] ICTAC2022; [77] SternNSRDS7; [78] SternNSRDS30

Usage
-----
  make compound-data-decomposition-estimate
  make compound-data-decomposition-estimate DECOMP_ARGS="--dry-run"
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
    parser = argparse.ArgumentParser(
        description="Write sourced estimatedDecompositionTemperature into compound-data JSON.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument(
        "--index",
        type=Path,
        default=Path("shared/processed/compound-data/index.json"),
    )
    parser.add_argument(
        "--compound-root",
        type=Path,
        default=Path("shared/processed/compound-data"),
    )
    parser.add_argument(
        "--nsrds21",
        type=Path,
        default=Path("shared/processed/nsrds21/nsrds21-arrhenius.json"),
    )
    parser.add_argument(
        "--stern7",
        type=Path,
        default=Path("shared/processed/stern-nsrds7/stern-equilibrium.json"),
    )
    parser.add_argument(
        "--stern30",
        type=Path,
        default=Path("shared/processed/stern-nsrds30/stern-equilibrium.json"),
    )
    parser.add_argument(
        "--report-dir",
        type=Path,
        default=Path("reports/compound-data"),
    )
    parser.add_argument("--dry-run", action="store_true")
    return parser


def main(argv: list[str] | None = None) -> int:
    from decomposition_estimation.compound_estimate_writer import CompoundEstimateWriter
    from decomposition_estimation.nsrds21_table import Nsrds21Table
    from decomposition_estimation.stern_table import SternTable

    args = _build_parser().parse_args(argv)
    table = Nsrds21Table(args.nsrds21)
    stern = SternTable(paths=[args.stern7, args.stern30])
    logger.info("NSRDS-21 Arrhenius rows: %s from %s", len(table.rows), args.nsrds21)
    logger.info("Stern equilibrium rows: %s from %s + %s", len(stern.rows), args.stern7, args.stern30)
    if not table.rows:
        logger.warning("No NSRDS-21 entries yet — OCR + build nsrds21 if needed")
    if not stern.rows:
        logger.warning(
            "No Stern equilibrium entries yet — make stern-nsrds-ocr / stern-nsrds-build"
        )

    writer = CompoundEstimateWriter(
        index_path=args.index,
        compound_root=args.compound_root,
        nsrds21=table,
        stern=stern,
    )
    report = writer.run(dry_run=args.dry_run)
    args.report_dir.mkdir(parents=True, exist_ok=True)
    out = {
        "scanned": report.scanned,
        "written": report.written,
        "writtenArrhenius": report.written_arrhenius,
        "writtenStern": report.written_stern,
        "skippedNoMatch": report.skipped_no_match,
        "skippedUnchanged": report.skipped_unchanged,
        "errors": report.errors,
        "nsrds21Rows": len(table.rows),
        "sternRows": len(stern.rows),
        "dryRun": args.dry_run,
    }
    report_path = args.report_dir / "decomposition-estimate-report.json"
    report_path.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    logger.info(
        "Done: scanned=%s written=%s (arrhenius=%s stern=%s) "
        "skipped=%s unchanged=%s errors=%s → %s",
        report.scanned,
        report.written,
        report.written_arrhenius,
        report.written_stern,
        report.skipped_no_match,
        report.skipped_unchanged,
        len(report.errors),
        report_path,
    )
    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
