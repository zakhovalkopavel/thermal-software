"""Pick the one plate frame whose figure caption was not read.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from aqueous_phase_diagrams.constants.handbook_crop import (
    CAPTION_FRAME_SIDE_PX,
    DIAGRAM_PAD_LEFT_PX,
)
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels

Belongs = Callable[[tuple[float, float], tuple[int, int, int, int]], bool]


class HandbookUnclaimedFrame:
    """Frame left after every other caption is matched to its own frame."""

    def __init__(self) -> None:
        self._labels = HandbookAxisLabels()

    def choose(
        self,
        frames: list[tuple[int, int, int, int]],
        words: list[dict[str, Any]],
        figure: int,
        belongs: Belongs,
    ) -> tuple[tuple[float, float], tuple[int, int, int, int]]:
        """Return the caption point and the frame that has no read caption."""
        target = self._labels.exact_caption_points(words, figure)
        if any(belongs(point, frame) for point in target for frame in frames):
            raise ValueError(f"caption Рис. {figure} was not read beside a frame")
        claimed: set[int] = set()
        for number in self._labels.claimed_figures(words):
            if number == figure:
                continue
            for point in self._labels.exact_caption_points(words, number):
                beside = [index for index, frame in enumerate(frames) if belongs(point, frame)]
                if beside:
                    claimed.update(beside)
                    continue
                nearest = self._side_frame(point, frames)
                if nearest is not None:
                    claimed.add(nearest)
        open_frames = [frame for index, frame in enumerate(frames) if index not in claimed]
        if len(open_frames) != 1:
            raise ValueError(f"caption Рис. {figure} was not read beside a frame")
        frame = open_frames[0]
        return (float(frame[0] + frame[2]) / 2.0, float(frame[3] + 24)), frame

    def _side_frame(
        self,
        point: tuple[float, float],
        frames: list[tuple[int, int, int, int]],
    ) -> int | None:
        """Frame beside a caption that sits just outside the caption band."""
        caption_x, caption_y = point
        best: tuple[float, int] | None = None
        reach = CAPTION_FRAME_SIDE_PX + DIAGRAM_PAD_LEFT_PX
        for index, frame in enumerate(frames):
            x0, y0, x1, y1 = frame
            if not (y0 - 8 <= caption_y <= y1 + 8):
                continue
            if caption_x < x0:
                gap = x0 - caption_x
            elif caption_x > x1:
                gap = caption_x - x1
            else:
                continue
            if gap > reach:
                continue
            if best is None or gap < best[0]:
                best = (gap, index)
        if best is None:
            return None
        return best[1]
