#!/usr/bin/env python3
"""OCR selected USGS Bulletin 2131 pages via page-ocr (local or Modal).

Refs:
  [60] RobieHemingway1995

Writes under the report dir:
  page-selections.json (seeded if missing)
  OCR/page-NNNN.txt
  OCR/page-NNNN.ocr.json
  OCR/page-NNNN.pdftotext.txt
  OCR/summary.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from page_ocr import dump_pages
from usgs_bulletin_2131.page_selections import (
    all_pdf_pages,
    default_page_selections,
)
from usgs_bulletin_2131.paths import (
    default_pdf_path,
    default_report_dir,
    default_source_dir,
)


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def _ensure_selections(path: Path) -> dict:
    """Always refresh selections to the current full-bulletin default."""
    data = default_page_selections()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"selections → {path} (scope={data.get('scope')})", flush=True)
    return data


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, default=default_pdf_path(root))
    parser.add_argument("--report-dir", type=Path, default=default_source_dir(root))
    parser.add_argument(
        "--selections",
        type=Path,
        default=None,
        help="page-selections.json (default: report-dir/page-selections.json)",
    )
    parser.add_argument(
        "--page",
        type=int,
        action="append",
        default=[],
        help="Limit OCR to these PDF pages (repeatable). Default: all in selections.",
    )
    parser.add_argument("--dpi", type=int, default=300)
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-OCR even when page-NNNN.txt already exists",
    )
    parser.add_argument(
        "--quant",
        default=None,
        help="Override PAGE_OCR_QUANT for this run (q8|bf16)",
    )
    args = parser.parse_args(argv)

    if not args.pdf.is_file():
        print(f"PDF not found: {args.pdf}", file=sys.stderr)
        return 1

    sel_path = args.selections or (
        args.report_dir / "page-selections.json"
        if (args.report_dir / "page-selections.json").is_file()
        else default_report_dir(root) / "page-selections.json"
    )
    selections = _ensure_selections(sel_path)
    pages = sorted(set(args.page)) if args.page else all_pdf_pages(selections)
    if not pages:
        print("no pages to OCR", file=sys.stderr)
        return 1

    dump_pages(
        source=args.pdf,
        report_dir=args.report_dir,
        pages=pages,
        dpi=args.dpi,
        force=args.force,
        quant=args.quant,
        summary_extra={
            "source": "RobieHemingway1995",
            "pdf": str(args.pdf),
        },
        ocr_dirname="OCR/usgs-bulletin-2131",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
