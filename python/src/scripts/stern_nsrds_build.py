#!/usr/bin/env python3
"""Build Stern NSRDS-7/30 datasets from Surya OCR dumps.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30

Outputs per source:
  shared/processed/stern-nsrds{N}/dataset/...
  shared/processed/stern-nsrds{N}/stern-equilibrium.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from stern_nsrds.build_dataset import SternDatasetBuilder
from stern_nsrds.paths import (
    default_ocr_dir,
    default_processed_dir,
    default_report_dir,
    normalize_source,
)


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def _build_one(root: Path, source: str, report_dir: Path | None, processed_dir: Path | None) -> dict:
    src = normalize_source(source)
    rdir = report_dir or default_report_dir(root, src)
    pdir = processed_dir or default_processed_dir(root, src)
    ocr_dir = default_ocr_dir(root, src)
    if not ocr_dir.is_dir():
        raise FileNotFoundError(f"OCR dir missing: {ocr_dir} (run make stern-nsrds-ocr SOURCE={src})")
    builder = SternDatasetBuilder(source=src, ocr_dir=ocr_dir, processed_dir=pdir)
    report = builder.build()
    build_dir = rdir / "build"
    build_dir.mkdir(parents=True, exist_ok=True)
    out = {
        "source": src,
        "ocrPages": report.ocr_pages,
        "compounds": report.compounds,
        "chapters": report.chapters,
        "equilibriumRows": report.equilibrium_rows,
        "errors": report.errors,
        "dataset": str(pdir / "dataset"),
        "equilibrium": str(pdir / "stern-equilibrium.json"),
    }
    (build_dir / "report.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    return out


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source",
        default="all",
        choices=["7", "30", "all"],
        help="Which monograph to build (default: all)",
    )
    parser.add_argument("--report-dir", type=Path, default=None)
    parser.add_argument("--processed-dir", type=Path, default=None)
    args = parser.parse_args(argv)

    sources = ["7", "30"] if args.source == "all" else [args.source]
    results = []
    errors = False
    for src in sources:
        try:
            # Per-source report/processed when building all
            rdir = args.report_dir if args.source != "all" else None
            pdir = args.processed_dir if args.source != "all" else None
            out = _build_one(root, src, rdir, pdir)
            results.append(out)
            print(json.dumps(out, indent=2))
            if out["errors"]:
                errors = True
        except FileNotFoundError as exc:
            print(str(exc), file=sys.stderr)
            errors = True
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
