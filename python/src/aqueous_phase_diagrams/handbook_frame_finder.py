"""Find drawn diagram frames on a handbook plate scan.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import cv2
import numpy as np

from aqueous_phase_diagrams.constants.handbook_axes import FRAME_MIN_INK_PX, FRAME_MIN_SIDE_PX


class HandbookFrameFinder:
    """Bounding boxes of large connected ink frames on one plate."""

    def boxes(self, mask: np.ndarray) -> list[tuple[int, int, int, int]]:
        """Return ``(x0, y0, x1, y1)`` for each frame-sized ink component."""
        ink = mask.astype(np.uint8)
        count, _labels, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
        found: list[tuple[int, int, int, int]] = []
        for index in range(1, count):
            x, y, width, height, area = (int(value) for value in stats[index])
            if width < FRAME_MIN_SIDE_PX or height < FRAME_MIN_SIDE_PX:
                continue
            if area < FRAME_MIN_INK_PX:
                continue
            found.append((x, y, x + width, y + height))
        found.sort(key=lambda box: (box[2] - box[0]) * (box[3] - box[1]), reverse=True)
        return found

    def nearest_below(
        self,
        boxes: list[tuple[int, int, int, int]],
        caption: tuple[float, float],
    ) -> tuple[int, int, int, int]:
        """Frame closest to a caption printed beside it or just under it."""
        caption_x, caption_y = caption
        best: tuple[float, tuple[int, int, int, int]] | None = None
        for box in boxes:
            x0, y0, x1, y1 = box
            if x0 <= caption_x <= x1 and y0 <= caption_y <= y1:
                continue
            if caption_y < y0 - 40:
                continue
            dx = 0.0 if x0 <= caption_x <= x1 else min(abs(caption_x - x0), abs(caption_x - x1))
            dy = 0.0 if y0 <= caption_y <= y1 else min(abs(caption_y - y0), abs(caption_y - y1))
            distance = dx + dy
            if best is None or distance < best[0]:
                best = (distance, box)
        if best is None:
            raise ValueError(f"no frame beside caption at ({caption_x:.0f}, {caption_y:.0f})")
        return best[1]
