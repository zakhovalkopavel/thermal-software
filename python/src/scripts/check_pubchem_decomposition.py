#!/usr/bin/env python3
"""
check_pubchem_decomposition.py — Scan every compound-data catalogue entry for a PubChem
decomposition temperature (Td).

Uses the existing PubChem stack (``PubchemSearcher`` / stored ``pubchem-*.jsonl`` first, then live
PUG). Successful responses are written to ``processed-compounds.json``; failures are appended to
``failed.log``; every found Td is flushed immediately into a clear dataset
(``decomposition-temperatures.json`` + ``.csv``).

Input
-----
  shared/processed/compound-data/index.json — catalogue compounds (CAS / formula / name)
  tmp/sources/physical-properties/pubchem/    — stored PubChem class files (optional; filled on fetch)
  PubChem PUG REST / PUG View              — when a stored experimental record is missing

Output (under --report-dir, default ``PUBCHEM_DIR`` = ``tmp/sources/physical-properties/pubchem/``)
------
  processed-compounds.json          — every successful PubChem response (resume state)
  decomposition-temperatures.json   — clear {compound → Td [K]} dataset (updated as soon as Td found)
  decomposition-temperatures.csv    — same rows as CSV
  failed.log                        — one tab-separated failure line per miss / error

  (Same folder as ``pubchem-*.jsonl`` / ``pubchem-references.jsonl``; gitignored with compound-data.)

Usage
-----
  make pubchem-decomposition-check
  make pubchem-decomposition-check PUBCHEM_ARGS="--limit 20"
  make pubchem-decomposition-check PUBCHEM_ARGS="--retry-failed"
  make pubchem-decomposition-check PUBCHEM_ARGS="--offline-only"
  docker compose run --rm python python src/scripts/check_pubchem_decomposition.py --limit 5

Spec
----
  docs/scripts/PUBCHEM_SPEC.md
"""
from __future__ import annotations

import argparse
import logging
import sys
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


def _build_parser() -> argparse.ArgumentParser:
    from pubchem.constants.pubchem import (
        PUBCHEM_BUSY_PAUSE, PUBCHEM_DELAY, PUBCHEM_DIR, PUBCHEM_MAX_WAIT,
    )

    parser = argparse.ArgumentParser(
        description="Scan catalogue compounds for PubChem decomposition temperatures.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__,
    )
    parser.add_argument(
        "--index",
        metavar="FILE",
        type=Path,
        default=Path("shared/processed/compound-data/index.json"),
        help="Compound-data index (default: %(default)s)",
    )
    parser.add_argument(
        "--out-dir",
        metavar="DIR",
        type=Path,
        default=Path(PUBCHEM_DIR),
        help="PubChem class-file folder (default: %(default)s)",
    )
    parser.add_argument(
        "--report-dir",
        metavar="DIR",
        type=Path,
        default=Path(PUBCHEM_DIR),
        help="Td scan outputs folder (default: %(default)s, same as --out-dir / PUBCHEM_DIR)",
    )
    parser.add_argument("--limit", metavar="N", type=int, default=None,
                        help="Scan at most N not-yet-processed compounds")
    parser.add_argument(
        "--compound-id",
        metavar="ID",
        action="append",
        default=[],
        help="Only these compoundId values (repeatable); useful for smoke checks",
    )
    parser.add_argument("--refresh", action="store_true",
                        help="Re-query compounds already in processed-compounds.json")
    parser.add_argument(
        "--retry-failed",
        action="store_true",
        help="Re-query only failures (failed.log + processed status ≠ ok), with --refresh",
    )
    parser.add_argument("--offline-only", action="store_true",
                        help="Only read stored pubchem-*.jsonl; do not call PubChem")
    parser.add_argument("--delay", metavar="S", type=float, default=PUBCHEM_DELAY,
                        help="Seconds between requests (default: %(default)s)")
    parser.add_argument("--busy-pause", metavar="S", type=float, default=PUBCHEM_BUSY_PAUSE,
                        help="First pause when PubChem is busy (default: %(default)s)")
    parser.add_argument("--max-wait", metavar="MIN", type=float, default=PUBCHEM_MAX_WAIT / 60,
                        help="Stop when busy pauses exceed MIN minutes (default: %(default)s)")
    parser.add_argument("-v", "--verbose", action="store_true", help="DEBUG logging")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    if args.verbose:
        logging.getLogger().setLevel(logging.DEBUG)
    if not args.index.is_file():
        logger.error("Not found: %s", args.index)
        return 1

    from pubchem.pubchem_client import PubchemClient
    from pubchem.pubchem_decomposition_scan import PubchemDecompositionScan
    from pubchem.pubchem_searcher import PubchemSearcher

    compounds = PubchemDecompositionScan.read_catalogue(args.index)
    if args.compound_id:
        wanted = set(args.compound_id)
        compounds = [row for row in compounds if row.compound_id in wanted]
        missing = wanted - {row.compound_id for row in compounds}
        if missing:
            logger.error("Unknown compoundId(s): %s", ", ".join(sorted(missing)))
            return 1
    logger.info("[pubchem-decomp] Catalogue compounds: %d", len(compounds))

    client = PubchemClient(delay=args.delay, busy_pause=args.busy_pause, max_wait=args.max_wait * 60)
    searcher = PubchemSearcher(args.out_dir, client, experimental=True)
    scan = PubchemDecompositionScan(
        searcher,
        args.report_dir,
        refresh=args.refresh,
        offline_only=args.offline_only,
        retry_failed=args.retry_failed,
    )
    return scan.run(compounds, limit=args.limit)


if __name__ == "__main__":
    sys.exit(main())
