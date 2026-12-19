"""Use a labeled full-width isotherm as a temperature tick.

A line such as −20 °C runs across the plot, so tick detection skips it.
The printed label still marks that level.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any

import numpy as np

from aqueous_phase_diagrams.constants.handbook_axes import (
    AXIS_LABEL_SIDE_PX,
    LEVEL_BAND_PX,
    LEVEL_INK_FRACTION,
    LEVEL_TICK_PX,
)
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from source_extract.diagrams.models.frame import Frame


class HandbookAxisLevels:
    """Labeled temperature lines that cross the frame."""

    def __init__(self, labels: HandbookAxisLabels | None = None) -> None:
        self._labels = labels or HandbookAxisLabels()

    def pixels(
        self,
        mask: np.ndarray,
        frame: Frame,
        words: list[dict[str, Any]],
        ticks: list[float],
    ) -> list[float]:
        """Tick pixels plus labeled levels that have no short tick."""
        found = list(ticks)
        corners = frame.corners()
        left = corners["bottomLeft"][0]
        top = corners["topLeft"][1]
        bottom = corners["bottomLeft"][1]
        for word in words:
            if self._labels.number(str(word["text"])) is None:
                continue
            cx = float(word["left"]) + float(word["width"]) / 2.0
            cy = float(word["top"]) + float(word["height"]) / 2.0
            if cx > left + 6 or cx < left - AXIS_LABEL_SIDE_PX:
                continue
            if cy < top - 8 or cy > bottom + 8:
                continue
            if any(abs(cy - pixel) <= LEVEL_TICK_PX for pixel in found):
                continue
            row = self._level_row(mask, frame, cy)
            if row is not None:
                found.append(row)
        return sorted(found)

    def _level_row(self, mask: np.ndarray, frame: Frame, y: float) -> float | None:
        for offset in range(0, 9):
            for row in (y + offset, y - offset):
                if self._crosses(mask, frame, row):
                    return float(row)
        return None

    def _crosses(self, mask: np.ndarray, frame: Frame, y: float) -> bool:
        corners = frame.corners()
        x0 = int(round(corners["bottomLeft"][0] + frame.line_width))
        x1 = int(round(corners["bottomRight"][0] - frame.line_width))
        if x1 - x0 < 20:
            return False
        row = int(round(y))
        y0 = max(0, row - LEVEL_BAND_PX)
        y1 = min(mask.shape[0], row + LEVEL_BAND_PX + 1)
        if y1 <= y0:
            return False
        band = mask[y0:y1, x0:x1]
        ink = band.any(axis=0)
        return float(ink.mean()) >= LEVEL_INK_FRACTION
