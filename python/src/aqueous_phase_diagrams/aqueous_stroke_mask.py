"""Clear the frame and the axis labels from a water-salt crop mask.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any

import numpy as np

from aqueous_phase_diagrams.constants.aqueous_curves import (
    FRAME_INSET_PX,
    MAX_LABEL_HEIGHT_PX,
    MAX_LABEL_WIDTH_PX,
    TEXT_PAD_PX,
)
from source_extract.diagrams.models.frame import Frame


class AqueousStrokeMask:
    """Frame band and outside axis-label boxes removed from the ink mask."""

    def clear_frame(self, mask: np.ndarray, frame: Frame) -> None:
        height, width = mask.shape
        for y in range(height):
            left = int(round(frame.left_x(float(y))))
            right = int(round(frame.right_x(float(y))))
            mask[y, max(0, left - FRAME_INSET_PX) : min(width, left + FRAME_INSET_PX + 1)] = False
            mask[y, max(0, right - FRAME_INSET_PX) : min(width, right + FRAME_INSET_PX + 1)] = False
        for x in range(width):
            top = int(round(frame.top_y(float(x))))
            bottom = int(round(frame.bottom_y(float(x))))
            mask[max(0, top - FRAME_INSET_PX) : min(height, top + FRAME_INSET_PX + 1), x] = False
            mask[max(0, bottom - FRAME_INSET_PX) : min(height, bottom + FRAME_INSET_PX + 1), x] = False

    def clear_words(self, mask: np.ndarray, words: list[dict[str, Any]], frame: Frame) -> None:
        height, width = mask.shape
        for word in words:
            if float(word["width"]) > MAX_LABEL_WIDTH_PX or float(word["height"]) > MAX_LABEL_HEIGHT_PX:
                continue
            cx = float(word["left"]) + float(word["width"]) / 2
            cy = float(word["top"]) + float(word["height"]) / 2
            if self._inside_plot(frame, cx, cy):
                continue
            x0 = max(0, int(word["left"]) - TEXT_PAD_PX)
            y0 = max(0, int(word["top"]) - TEXT_PAD_PX)
            x1 = min(width, int(word["left"] + word["width"]) + TEXT_PAD_PX)
            y1 = min(height, int(word["top"] + word["height"]) + TEXT_PAD_PX)
            mask[y0:y1, x0:x1] = False

    def _inside_plot(self, frame: Frame, x: float, y: float) -> bool:
        return frame.left_x(y) < x < frame.right_x(y) and frame.top_y(x) < y < frame.bottom_y(x)
