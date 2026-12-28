"""CLI dispatch for phase-diagram extraction."""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from phase_diagrams import SourceRegistry
from phase_diagrams.cli.binary import _cmd_calibrate, _cmd_extract
from phase_diagrams.cli.dataset import _cmd_compare, _cmd_promote, _cmd_validate
from phase_diagrams.cli.figures import _cmd_index_figures, _cmd_tile
from phase_diagrams.cli.isotherms import _cmd_auto, _cmd_auto_overlay, _cmd_detect_isotherms
from phase_diagrams.cli.nbs import (
    _cmd_nbs_bibliography,
    _cmd_nbs_index,
    _cmd_nbs_refs,
    _cmd_nbs_suggest,
)
from phase_diagrams.cli.parser import _build_parser
from phase_diagrams.cli.ternary import _cmd_new, _cmd_nodes, _cmd_trace_curves


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    dataset = Path(args.dataset)
    work = Path(args.work_dir)
    if dataset.name == "aqueous-phase-diagrams":
        from aqueous_phase_diagrams.handbook_file_rename import HandbookFileRename
        from aqueous_phase_diagrams.handbook_system_stem import HandbookSystemStem

        HandbookFileRename(
            crop_dir=Path("/app/tmp/sources/solutions/phase-diagrams/handbook-crops"),
            work_dir=work,
            dataset_dir=dataset,
        ).run()
        if getattr(args, "system", None):
            args.system = HandbookSystemStem().resolve(
                str(args.system),
                work_dir=work,
                dataset_dir=dataset,
            )
        if args.command == "extract":
            from aqueous_phase_diagrams.aqueous_extract_ready import AqueousExtractReady

            try:
                AqueousExtractReady(
                    crop_dir=Path("/app/tmp/sources/solutions/phase-diagrams/handbook-crops"),
                    work_dir=work,
                    dataset_dir=dataset,
                ).ensure(str(args.system))
            except (ValueError, KeyError, FileNotFoundError, OSError) as exc:
                print(f"[extract] error: {exc}", file=sys.stderr)
                return 2
    try:
        if args.command == "validate":
            return _cmd_validate(args, dataset, work)
        if args.command == "nbs-suggest":
            return _cmd_nbs_suggest(args, work, dataset)
        if args.command == "compare":
            return _cmd_compare(args, dataset, work)
        if args.command == "promote":
            return _cmd_promote(args, dataset, work)
        registry = SourceRegistry(dataset)
        handlers = {
            "index-figures": lambda: _cmd_index_figures(args, registry, work),
            "tile": lambda: _cmd_tile(args, registry, work),
            "calibrate": lambda: _cmd_calibrate(args, dataset, registry, work),
            "extract": lambda: _cmd_extract(args, dataset, registry, work),
            "extract-batch": lambda: _cmd_extract_batch(args, dataset, work),
            "new": lambda: _cmd_new(args, dataset, registry, work),
            "trace-curves": lambda: _cmd_trace_curves(args, dataset, registry, work),
            "nodes": lambda: _cmd_nodes(args, dataset, registry, work),
            "detect-isotherms": lambda: _cmd_detect_isotherms(args, dataset, registry, work),
            "auto-overlay": lambda: _cmd_auto_overlay(args, dataset, registry, work),
            "auto": lambda: _cmd_auto(args, dataset, registry, work),
            "nbs-index": lambda: _cmd_nbs_index(args, registry, work),
            "nbs-bibliography": lambda: _cmd_nbs_bibliography(args, registry, work),
            "nbs-refs": lambda: _cmd_nbs_refs(args, registry, work),
        }
        return handlers[args.command]()
    except (ValueError, KeyError, FileNotFoundError) as exc:
        print(f"[{args.command}] error: {exc}", file=sys.stderr)
        return 2


def _cmd_extract_batch(args: Any, dataset: Path, work: Path) -> int:
    """Extract pending water-salt drafts after rebuilding config and seeds."""
    import json

    from aqueous_phase_diagrams.aqueous_extract_ready import AqueousExtractReady

    if dataset.name != "aqueous-phase-diagrams":
        print("[extract-batch] error: batch Analyze is for water-salt drafts", file=sys.stderr)
        return 2

    def extract(system_id: str) -> int:
        args.system = system_id
        return _cmd_extract(args, dataset, SourceRegistry(dataset), work)

    result = AqueousExtractReady(
        crop_dir=Path("/app/tmp/sources/solutions/phase-diagrams/handbook-crops"),
        work_dir=work,
        dataset_dir=dataset,
    ).run_pending(extract)
    print(json.dumps(result, ensure_ascii=False), flush=True)
    if result["failed"] or result["missingConfig"]:
        return 1
    return 0
