#!/usr/bin/env python3
"""OCR NSRDS-NBS 21 pages via page-ocr (Surya). Default backend: local.

Refs:
  [74] NSRDS21

Writes under the report dir:
  page-selections.json
  ocr/page-NNNN.txt          — Surya lines (dataset authority)
  ocr/page-NNNN.ocr.json     — raw engine dump
  ocr/page-NNNN.pdftotext.txt — Poppler layer (debug only)
  ocr/summary.json
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

from nsrds21.page_selections import all_pdf_pages, default_page_selections
from nsrds21.paths import default_pdf_path, default_report_dir


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def _ensure_selections(path: Path, pdf_page_count: int) -> dict:
    data = default_page_selections(pdf_page_count=pdf_page_count)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"selections → {path} (scope={data.get('scope')})", flush=True)
    return data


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
    parser.add_argument("--pdf", type=Path, default=default_pdf_path(root))
    parser.add_argument("--report-dir", type=Path, default=default_report_dir(root))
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
        print(
            "Place nbsnsrds21.pdf under shared/sources/nsrds21/ or tmp/sources/",
            file=sys.stderr,
        )
        return 1

    page_count = _pdf_page_count(args.pdf)
    sel_path = args.selections or (args.report_dir / "page-selections.json")
    selections = _ensure_selections(sel_path, page_count)
    pages = sorted(set(args.page)) if args.page else all_pdf_pages(selections)
    if not pages:
        print("no pages to OCR", file=sys.stderr)
        return 1

    ocr_dir = args.report_dir / "ocr"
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
            render_page(
                args.pdf,
                page,
                dpi=args.dpi,
                cache_dir=ocr_dir / "cache",
            )
        )
        lines = ocr_page_image(
            image,
            config=cfg,
            predictor=predictor,
            raw_dump_path=raw_path,
            dpi=args.dpi,
        )
        text_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        _dump_pdftotext(args.pdf, page, layer_path)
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
        "source": "NSRDS21",
        "refKey": "NSRDS21",
        "backend": cfg.backend,
        "engine": cfg.engine,
        "quant": cfg.quant,
        "dpi": args.dpi,
        "pdf": str(args.pdf),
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
