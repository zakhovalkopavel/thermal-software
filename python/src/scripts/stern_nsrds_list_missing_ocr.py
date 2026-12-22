#!/usr/bin/env python3
"""List Stern NSRDS PDF pages that lack Surya ``page-NNNN.txt`` dumps.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from stern_nsrds.page_selections import all_pdf_pages, default_page_selections
from stern_nsrds.paths import (
    default_ocr_dir,
    default_pdf_page_count,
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


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, choices=["7", "30"])
    parser.add_argument("--report-dir", type=Path, default=None)
    parser.add_argument("--write-selections", action="store_true")
    parser.add_argument("--pdf-pages", type=int, default=None)
    args = parser.parse_args(argv)

    source = normalize_source(args.source)
    report_dir = args.report_dir or default_report_dir(root, source)
    count = args.pdf_pages or default_pdf_page_count(source)
    sel_path = report_dir / "page-selections.json"
    if args.write_selections or not sel_path.is_file():
        data = default_page_selections(source, pdf_page_count=count)
        sel_path.parent.mkdir(parents=True, exist_ok=True)
        sel_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    else:
        data = json.loads(sel_path.read_text(encoding="utf-8"))

    ocr_dir = default_ocr_dir(root, source)
    missing: list[int] = []
    for page in all_pdf_pages(data):
        if not (ocr_dir / f"page-{page:04d}.txt").is_file():
            missing.append(page)
    print(" ".join(str(p) for p in missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
