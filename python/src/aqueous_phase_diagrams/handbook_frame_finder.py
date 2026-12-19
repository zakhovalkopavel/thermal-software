"""Find drawn diagram frames on a handbook plate scan.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import cv2
import numpy as np

from aqueous_phase_diagrams.constants.handbook_axes import (
    FRAME_MIN_INK_PX,
    FRAME_MIN_SIDE_PX,
    FRAME_OVERLAP_MERGE_FRACTION,
)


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
        return self._merged(found)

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

    def _merged(
        self,
        boxes: list[tuple[int, int, int, int]],
    ) -> list[tuple[int, int, int, int]]:
        """Join split pieces of one plate when their boxes heavily overlap."""
        remaining = list(boxes)
        merged: list[tuple[int, int, int, int]] = []
        while remaining:
            current = remaining.pop(0)
            changed = True
            while changed:
                changed = False
                kept: list[tuple[int, int, int, int]] = []
                for other in remaining:
                    if self._overlap_fraction(current, other) >= FRAME_OVERLAP_MERGE_FRACTION:
                        current = self._union(current, other)
                        changed = True
                    else:
                        kept.append(other)
                remaining = kept
            merged.append(current)
        merged.sort(key=lambda box: (box[2] - box[0]) * (box[3] - box[1]), reverse=True)
        return merged

    @staticmethod
    def _union(
        left: tuple[int, int, int, int],
        right: tuple[int, int, int, int],
    ) -> tuple[int, int, int, int]:
        return (
            min(left[0], right[0]),
            min(left[1], right[1]),
            max(left[2], right[2]),
            max(left[3], right[3]),
        )

    @staticmethod
    def _overlap_fraction(
        left: tuple[int, int, int, int],
        right: tuple[int, int, int, int],
    ) -> float:
        x0 = max(left[0], right[0])
        y0 = max(left[1], right[1])
        x1 = min(left[2], right[2])
        y1 = min(left[3], right[3])
        if x1 <= x0 or y1 <= y0:
            return 0.0
        intersection = (x1 - x0) * (y1 - y0)
        left_area = (left[2] - left[0]) * (left[3] - left[1])
        right_area = (right[2] - right[0]) * (right[3] - right[1])
        return intersection / min(left_area, right_area)
