"""Find the handbook page where a figure is drawn.

The figure index stores the caption page. The drawn plate is often a
neighbouring page whose Surya dump is only the short label ``Рис. N.``.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import re
from pathlib import Path

from aqueous_phase_diagrams.constants.handbook_crop import (
    HANDBOOK_PAGE_COUNT,
    PLATE_SEARCH_AFTER,
    PLATE_SEARCH_BEFORE,
)

_SHORT_LABEL = re.compile(
    r"^(?:Рис|рис|Puc|Pac|Риc|Pric)[\s.`'´]*(\d{1,3})\.?\s*$"
)


class HandbookPlateLocator:
    """Caption page → drawn plate page, using Surya dumps only."""

    def __init__(self, ocr_dir: Path, page_count: int = HANDBOOK_PAGE_COUNT) -> None:
        self._ocr_dir = ocr_dir
        self._page_count = page_count
        self._labels: dict[int, set[int]] = {}

    def plate_page(self, figure: int, caption_page: int) -> int:
        """Page whose short label is this figure, else the caption page."""
        hits: list[int] = []
        start = max(1, caption_page - PLATE_SEARCH_BEFORE)
        stop = min(self._page_count, caption_page + PLATE_SEARCH_AFTER)
        for page in range(start, stop + 1):
            if figure in self._page_labels(page):
                hits.append(page)
        if not hits:
            return caption_page
        return min(hits, key=lambda page: (abs(page - caption_page), -page))

    def _page_labels(self, page: int) -> set[int]:
        cached = self._labels.get(page)
        if cached is not None:
            return cached
        labels: set[int] = set()
        path = self._ocr_dir / f"page-{page:04d}.txt"
        if path.is_file():
            for raw in path.read_text(encoding="utf-8", errors="replace").splitlines():
                match = _SHORT_LABEL.match(raw.strip())
                if match:
                    labels.add(int(match.group(1)))
        self._labels[page] = labels
        return labels
