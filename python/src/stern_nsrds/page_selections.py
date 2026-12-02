"""Page maps for Stern NSRDS-7 / 30 (full monograph OCR).

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from typing import Any

from stern_nsrds.paths import (
    default_pdf_page_count,
    normalize_source,
    printed_to_pdf_offset,
    ref_key,
)


def pdf_from_printed(printed: int, source: str) -> int:
    return printed + printed_to_pdf_offset(source)


def default_page_selections(
    source: str,
    *,
    pdf_page_count: int | None = None,
) -> dict[str, Any]:
    """Select **all** PDF pages so the OCR dump retains every page."""
    src = normalize_source(source)
    count = pdf_page_count if pdf_page_count is not None else default_pdf_page_count(src)
    offset = printed_to_pdf_offset(src)
    return {
        "source": f"SternNSRDS{src}",
        "refKey": ref_key(src),
        "printedToPdfOffset": offset,
        "pdfPageCount": count,
        "scope": "full-monograph",
        "selections": [
            {
                "id": "full-monograph",
                "kind": "full",
                "pdfPages": list(range(1, count + 1)),
                "note": "Covers, front matter, salt sections, indexes",
            }
        ],
    }


def all_pdf_pages(selections: dict[str, Any]) -> list[int]:
    pages: set[int] = set()
    for block in selections.get("selections") or []:
        pages.update(int(p) for p in block.get("pdfPages") or [])
    return sorted(pages)
