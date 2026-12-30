#!/usr/bin/env python3
"""List NSRDS-21 PDF pages that lack Surya ``page-NNNN.txt`` dumps.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from nsrds21.page_selections import all_pdf_pages, default_page_selections
from nsrds21.paths import default_ocr_dir, default_report_dir


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report-dir", type=Path, default=default_report_dir(root))
    parser.add_argument(
        "--write-selections",
        action="store_true",
        help="Refresh page-selections.json before listing",
    )
    parser.add_argument(
        "--pdf-pages",
        type=int,
        default=660,
        help="PDF page count for selections (default: 660)",
    )
    args = parser.parse_args(argv)

    sel_path = args.report_dir / "page-selections.json"
    if args.write_selections or not sel_path.is_file():
        data = default_page_selections(pdf_page_count=args.pdf_pages)
        sel_path.parent.mkdir(parents=True, exist_ok=True)
        sel_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    else:
        data = json.loads(sel_path.read_text(encoding="utf-8"))

    ocr_dir = default_ocr_dir(root)
    missing: list[int] = []
    for page in all_pdf_pages(data):
        if not (ocr_dir / f"page-{page:04d}.txt").is_file():
            missing.append(page)
    print(" ".join(str(p) for p in missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
