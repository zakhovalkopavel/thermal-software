"""Page map for NSRDS-NBS 21 (printed page + offset → PDF).

Refs:
  [74] NSRDS21

Front matter / Roman pages occupy PDF 1–20; Arabic printed page 1 starts at PDF 21
(offset = 20). The Internet Archive PDF has 660 pages; printed monograph is ~645 pp.
"""

from __future__ import annotations

from typing import Any

# Printed Arabic page → PDF page.
PRINTED_TO_PDF_OFFSET = 20

# Full PDF page count for the local Internet Archive scan.
PDF_PAGE_COUNT = 660

# Contents-aligned section starts (printed pages from TOC).
_PRINTED_SECTIONS: list[tuple[str, str, int, int]] = [
    # id, kind, printed_lo, printed_hi (inclusive)
    ("introduction", "theory", 1, 9),
    ("complex-fissions-molecular-elimination", "theory", 10, 13),
    ("cyclic-compound-reactions", "theory", 14, 19),
    ("isomerization-reactions", "theory", 20, 22),
    ("simple-bond-fission-reactions", "theory", 23, 36),
    ("free-radical-reactions", "theory", 37, 39),
    ("appendix-a-group-additivity", "appendix", 40, 50),
    ("appendix-b-frequencies", "appendix", 51, 52),
    ("appendix-c-internal-rotations", "appendix", 53, 54),
    ("appendix-d-free-radicals", "appendix", 55, 60),
    ("references-I-VI", "references", 61, 62),
    ("data-sheets", "dataSheet", 63, 640),
]


def pdf_from_printed(printed: int) -> int:
    """Convert Arabic printed page to PDF page index (1-based)."""
    return printed + PRINTED_TO_PDF_OFFSET


def default_page_selections(*, pdf_page_count: int = PDF_PAGE_COUNT) -> dict[str, Any]:
    """Select **all** PDF pages so the OCR dump retains every page of the monograph."""
    selections: list[dict[str, Any]] = [
        {
            "id": "covers-and-roman",
            "kind": "frontMatter",
            "pdfPages": list(range(1, min(21, pdf_page_count + 1))),
            "note": "Covers, title, TOC, Roman numerals (no Arabic printed page)",
        }
    ]
    for sid, kind, plo, phi in _PRINTED_SECTIONS:
        if plo <= 0:
            continue
        pdf_pages = [
            p
            for p in range(pdf_from_printed(plo), pdf_from_printed(phi) + 1)
            if 1 <= p <= pdf_page_count
        ]
        if not pdf_pages:
            continue
        selections.append(
            {
                "id": sid,
                "kind": kind,
                "printedPages": list(range(plo, phi + 1)),
                "pdfPages": pdf_pages,
            }
        )
    # Trailing PDF pages past the last mapped printed page (back matter / blanks).
    last_mapped = max(p for s in selections for p in s["pdfPages"])
    if last_mapped < pdf_page_count:
        selections.append(
            {
                "id": "trailing",
                "kind": "backMatter",
                "pdfPages": list(range(last_mapped + 1, pdf_page_count + 1)),
            }
        )
    return {
        "source": "NSRDS21",
        "refKey": "NSRDS21",
        "printedToPdfOffset": PRINTED_TO_PDF_OFFSET,
        "pdfPageCount": pdf_page_count,
        "scope": "full-monograph",
        "selections": selections,
    }


def all_pdf_pages(selections: dict[str, Any]) -> list[int]:
    """Sorted unique PDF pages from a selections document."""
    pages: set[int] = set()
    for block in selections.get("selections") or []:
        pages.update(int(p) for p in block.get("pdfPages") or [])
    return sorted(pages)
