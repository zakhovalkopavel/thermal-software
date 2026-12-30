#!/usr/bin/env python3
"""OCR Stern NSRDS-7 / 30 pages via page-ocr (Surya). Default backend: local.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30

Writes under the report dir:
  page-selections.json
  OCR/page-NNNN.txt
  OCR/page-NNNN.ocr.json
  OCR/page-NNNN.pdftotext.txt
  OCR/summary.json
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

from page_ocr import dump_pages
from stern_nsrds.page_selections import all_pdf_pages, default_page_selections
from stern_nsrds.paths import (
    default_pdf_path,
    default_report_dir,
    default_source_dir,
    normalize_source,
    ref_key,
)


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def _pdf_page_count(pdf: Path) -> int:
    result = subprocess.run(
        ["pdfinfo", str(pdf)],
        check=True,
        capture_output=True,
        text=True,
    )
    for line in result.stdout.splitlines():
        if line.lower().startswith("pages:"):
            return int(line.split(":", 1)[1].strip())
    raise RuntimeError(f"Could not read page count from pdfinfo for {pdf}")


def main(argv: list[str] | None = None) -> int:
    root = _repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source",
        required=True,
        choices=["7", "30"],
        help="NSRDS-NBS part: 7=sulfates, 30=carbonates",
    )
    parser.add_argument("--pdf", type=Path, default=None)
    parser.add_argument("--report-dir", type=Path, default=None)
    parser.add_argument("--page", type=int, action="append", default=[])
    parser.add_argument("--dpi", type=int, default=300)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)

    source = normalize_source(args.source)
    pdf = args.pdf or default_pdf_path(root, source)
    report_dir = args.report_dir or default_source_dir(root, source)

    if not pdf.is_file():
        print(f"PDF not found: {pdf}", file=sys.stderr)
        print(
            f"Place the Stern NSRDS-{source} PDF under shared/sources/stern-nsrds{source}/ "
            "or tmp/sources/chemical-kinetics/salt-decomposition/",
            file=sys.stderr,
        )
        return 1

    page_count = _pdf_page_count(pdf)
    sel_path = report_dir / "OCR" / f"nsrds-{source}" / "page-selections.json"
    selections = default_page_selections(source, pdf_page_count=page_count)
    sel_path.parent.mkdir(parents=True, exist_ok=True)
    sel_path.write_text(json.dumps(selections, indent=2) + "\n", encoding="utf-8")
    print(f"selections → {sel_path} (scope={selections.get('scope')})", flush=True)

    pages = sorted(set(args.page)) if args.page else all_pdf_pages(selections)
    if not pages:
        print("no pages to OCR", file=sys.stderr)
        return 1

    dump_pages(
        source=pdf,
        report_dir=report_dir,
        pages=pages,
        dpi=args.dpi,
        force=args.force,
        quant=args.quant,
        summary_extra={
            "source": f"SternNSRDS{source}",
            "refKey": ref_key(source),
            "pdf": str(pdf),
            "pdfPageCount": page_count,
        },
        ocr_dirname=f"OCR/nsrds-{source}",
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
