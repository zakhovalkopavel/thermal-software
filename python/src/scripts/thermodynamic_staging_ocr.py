#!/usr/bin/env python3
"""OCR selected pages from a thermochemical staging PDF via page-ocr (Modal/local).

Refs:
  [63] Mao2005
  [64] Pankratz1982
  [65] Jung2009AlTiO

Writes under ``--report-dir`` / ``--ocr-dirname``:
  page-selections.json
  page-NNNN.txt
  page-NNNN.ocr.json
  page-NNNN.pdftotext.txt
  OCR/summary.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from page_ocr import dump_pages


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, required=True)
    parser.add_argument("--report-dir", type=Path, required=True)
    parser.add_argument(
        "--ocr-dirname",
        default=None,
        help="Dump folder under --report-dir (default: OCR/<source-id>)",
    )
    parser.add_argument("--source-id", required=True, help="Coverage / summary id")
    parser.add_argument("--ref", required=True, help="RefKey name string")
    parser.add_argument(
        "--page",
        type=int,
        action="append",
        default=[],
        help="PDF page to OCR (repeatable)",
    )
    parser.add_argument(
        "--selections",
        type=Path,
        default=None,
        help="Optional page-selections.json; used when --page omitted",
    )
    parser.add_argument("--dpi", type=int, default=300)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)

    if not args.pdf.is_file():
        print(f"PDF not found: {args.pdf}", file=sys.stderr)
        return 1

    ocr_dirname = args.ocr_dirname or f"OCR/{args.source_id}"
    pages = sorted(set(args.page))
    dump_dir = args.report_dir / ocr_dirname
    sel_path = args.selections or (dump_dir / "page-selections.json")
    if not pages and sel_path.is_file():
        sel = json.loads(sel_path.read_text(encoding="utf-8"))
        pages = sorted({int(p) for p in sel.get("pdfPages") or []})
    if not pages:
        print("no pages to OCR (pass --page or selections)", file=sys.stderr)
        return 1

    dump_dir.mkdir(parents=True, exist_ok=True)
    if not sel_path.is_file():
        sel_path.write_text(
            json.dumps(
                {
                    "sourceId": args.source_id,
                    "ref": args.ref,
                    "pdf": str(args.pdf),
                    "pdfPages": pages,
                    "note": "Priority pages for calculable staging extract",
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    dump_pages(
        source=args.pdf,
        report_dir=args.report_dir,
        pages=pages,
        dpi=args.dpi,
        force=args.force,
        quant=args.quant,
        summary_extra={
            "sourceId": args.source_id,
            "ref": args.ref,
            "pdf": str(args.pdf),
        },
        ocr_dirname=ocr_dirname,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
