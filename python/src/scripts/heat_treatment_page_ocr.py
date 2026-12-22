#!/usr/bin/env python3
"""OCR one heat-treatment source via page-ocr (Modal/local Surya).

Writes under ``--report-dir`` / ``--ocr-dirname``:
  page-selections.json
  page-NNNN.txt
  page-NNNN.ocr.json
  page-NNNN.pdftotext.txt  (PDF only, best-effort)
  summary.json

Refs:
  docs/plans/QUENCH_SOURCE_PICKLIST.md
  docs/scripts/OCR_POLICY.md — Surya dumps are authoritative for datasets.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from page_ocr import dump_pages


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--report-dir", type=Path, required=True)
    parser.add_argument(
        "--ocr-dirname",
        default="OCR",
        help="Dump folder under --report-dir (use OCR/<source-id> for grouped sources)",
    )
    parser.add_argument("--source-id", required=True)
    parser.add_argument("--ref", required=True)
    parser.add_argument("--page", type=int, action="append", default=[])
    parser.add_argument(
        "--image",
        type=Path,
        action="append",
        default=[],
        help="Ordered raster pages (multi-PNG scans); page i uses image i",
    )
    parser.add_argument("--dpi", type=int, default=300)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)

    images = list(args.image)
    if images:
        for img in images:
            if not img.is_file():
                print(f"image not found: {img}", file=sys.stderr)
                return 1
        pages = list(range(1, len(images) + 1)) if not args.page else sorted(set(args.page))
    else:
        if not args.source.is_file():
            print(f"source not found: {args.source}", file=sys.stderr)
            return 1
        pages = sorted(set(args.page))
        if not pages:
            print("no pages to OCR (pass --page)", file=sys.stderr)
            return 1

    dump_dir = args.report_dir / args.ocr_dirname
    dump_dir.mkdir(parents=True, exist_ok=True)
    sel_path = dump_dir / "page-selections.json"
    if not sel_path.is_file():
        sel_path.write_text(
            json.dumps(
                {
                    "sourceId": args.source_id,
                    "ref": args.ref,
                    "source": str(args.source),
                    "images": [str(p) for p in images],
                    "pdfPages": pages,
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    dump_pages(
        source=args.source,
        report_dir=args.report_dir,
        pages=pages,
        dpi=args.dpi,
        force=args.force,
        quant=args.quant,
        images=images or None,
        summary_extra={"sourceId": args.source_id, "ref": args.ref},
        write_pdftotext=True,
        pdftotext_best_effort=True,
        ocr_dirname=args.ocr_dirname,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
