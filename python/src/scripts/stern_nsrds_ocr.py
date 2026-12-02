#!/usr/bin/env python3
"""OCR Stern NSRDS-7 / 30 pages via page-ocr (Surya). Default backend: local.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30

Writes under the report dir:
  page-selections.json
  ocr/page-NNNN.txt
  ocr/page-NNNN.ocr.json
  ocr/page-NNNN.pdftotext.txt
  ocr/summary.json
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

from stern_nsrds.page_selections import all_pdf_pages, default_page_selections
from stern_nsrds.paths import (
    default_pdf_path,
    default_report_dir,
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


def _dump_pdftotext(pdf: Path, page: int, out_path: Path) -> None:
    result = subprocess.run(
        [
            "pdftotext",
            "-layout",
            "-f",
            str(page),
            "-l",
            str(page),
            str(pdf),
            "-",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    out_path.write_text(result.stdout, encoding="utf-8")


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
    report_dir = args.report_dir or default_report_dir(root, source)

    if not pdf.is_file():
        print(f"PDF not found: {pdf}", file=sys.stderr)
        print(
            f"Place nbsnsrds{source}.pdf under shared/sources/stern-nsrds{source}/ or tmp/sources/",
            file=sys.stderr,
        )
        return 1

    page_count = _pdf_page_count(pdf)
    sel_path = report_dir / "page-selections.json"
    selections = default_page_selections(source, pdf_page_count=page_count)
    sel_path.parent.mkdir(parents=True, exist_ok=True)
    sel_path.write_text(json.dumps(selections, indent=2) + "\n", encoding="utf-8")
    print(f"selections → {sel_path} (scope={selections.get('scope')})", flush=True)

    pages = sorted(set(args.page)) if args.page else all_pdf_pages(selections)
    if not pages:
        print("no pages to OCR", file=sys.stderr)
        return 1

    ocr_dir = report_dir / "ocr"
    ocr_dir.mkdir(parents=True, exist_ok=True)

    from page_ocr import load_ocr_config, ocr_page_image, prepare_local_predictor, render_page

    cfg = load_ocr_config(quant_override=args.quant)
    predictor = None
    if cfg.backend == "local":
        print(
            f"preparing local predictor engine={cfg.engine} quant={cfg.quant}",
            flush=True,
        )
        predictor = prepare_local_predictor(cfg)
    else:
        print(
            f"using PAGE_OCR_BACKEND={cfg.backend} engine={cfg.engine} quant={cfg.quant}",
            flush=True,
        )

    results: list[dict] = []
    for page in pages:
        text_path = ocr_dir / f"page-{page:04d}.txt"
        raw_path = ocr_dir / f"page-{page:04d}.ocr.json"
        layer_path = ocr_dir / f"page-{page:04d}.pdftotext.txt"

        if text_path.is_file() and not args.force:
            print(f"skip pdf page {page} (exists; use --force)", flush=True)
            results.append(
                {
                    "pdfPage": page,
                    "skipped": True,
                    "text": str(text_path),
                    "raw": str(raw_path),
                    "pdftotext": str(layer_path),
                }
            )
            continue

        print(f"OCR pdf page {page}…", flush=True)
        image = np.array(
            render_page(pdf, page, dpi=args.dpi, cache_dir=ocr_dir / "cache")
        )
        lines = ocr_page_image(
            image,
            config=cfg,
            predictor=predictor,
            raw_dump_path=raw_path,
            dpi=args.dpi,
        )
        text_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        _dump_pdftotext(pdf, page, layer_path)
        results.append(
            {
                "pdfPage": page,
                "skipped": False,
                "lines": len(lines),
                "text": str(text_path),
                "raw": str(raw_path),
                "pdftotext": str(layer_path),
            }
        )

    summary = {
        "source": f"SternNSRDS{source}",
        "refKey": ref_key(source),
        "backend": cfg.backend,
        "engine": cfg.engine,
        "quant": cfg.quant,
        "dpi": args.dpi,
        "pdf": str(pdf),
        "pdfPageCount": page_count,
        "pages": results,
    }
    summary_path = ocr_dir / "summary.json"
    summary_path.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(
        json.dumps(
            {
                "ocrPages": len(results),
                "ran": sum(1 for r in results if not r.get("skipped")),
                "skipped": sum(1 for r in results if r.get("skipped")),
                "summary": str(summary_path),
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
