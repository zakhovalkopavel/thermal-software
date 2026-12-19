"""Keep a freezing walk on the stroke that continues its heading.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import math

import numpy as np

from aqueous_phase_diagrams.constants.aqueous_curves import (
    CORNER_SPAN_PX,
    STEP_GAP_PX,
    STROKE_WOBBLE_PX,
)
from source_extract.diagrams.models.frame import Frame

_STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))


class AqueousStrokeAhead:
    """Next freezing pixel, including a short gap onto the continuing stroke."""

    def heading(self, path: list[tuple[float, float]]) -> tuple[float, float]:
        """Recent stroke direction, over the corner span when the path is long enough."""
        if len(path) < 2:
            return (1.0, 0.0)
        span = min(CORNER_SPAN_PX, len(path) - 1)
        return (path[-1][0] - path[-1 - span][0], path[-1][1] - path[-1 - span][1])

    def rising_right(self, path: list[tuple[float, float]]) -> bool:
        """True when the recent stroke is climbing toward higher composition."""
        guide = self.heading(path)
        return guide[1] < 0 and guide[0] >= 0

    def rise_step(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        choice: tuple[int, int] | None,
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        frame: Frame,
        path: list[tuple[float, float]],
    ) -> tuple[int, int] | None:
        """Keep a rising salt walk off a leftward label leader."""
        guide = self.heading(path)
        if choice is not None and self._stays_right(
            skeleton, current, choice, seen, blocked, frame, guide
        ):
            return choice
        return self._forward_rise(skeleton, current, seen, blocked, frame, guide)

    def _stays_right(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        point: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        frame: Frame,
        guide: tuple[float, float],
    ) -> bool:
        if point[0] >= current[0]:
            return True
        if point[0] < current[0] - STROKE_WOBBLE_PX:
            return False
        end = self.end_point(skeleton, point, seen | {current}, blocked, guide, frame)
        if (
            point[1] < current[1]
            and end[1] <= point[1]
            and end[0] >= point[0] - STROKE_WOBBLE_PX
        ):
            return True
        return end[0] >= current[0]

    def _forward_rise(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        frame: Frame,
        guide: tuple[float, float],
    ) -> tuple[int, int] | None:
        height, width = skeleton.shape
        best: tuple[float, tuple[int, int]] | None = None
        for dy in range(-STEP_GAP_PX, 1):
            for dx in range(0, STEP_GAP_PX + 1):
                gap = math.hypot(dx, dy)
                if gap < 1 or gap > STEP_GAP_PX:
                    continue
                point = (current[0] + dx, current[1] + dy)
                if point in seen or point in blocked:
                    continue
                if not self._open(skeleton, point, frame, width, height):
                    continue
                score = self.score(skeleton, current, point, seen, blocked, guide, frame)
                if best is None or score > best[0]:
                    best = (score, point)
        return None if best is None else best[1]

    def next_point(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
    ) -> tuple[int, int] | None:
        height, width = skeleton.shape
        best: tuple[float, tuple[int, int]] | None = None
        for dy in range(-STEP_GAP_PX, STEP_GAP_PX + 1):
            for dx in range(-STEP_GAP_PX, STEP_GAP_PX + 1):
                gap = math.hypot(dx, dy)
                if gap < 1 or gap > STEP_GAP_PX:
                    continue
                point = (current[0] + dx, current[1] + dy)
                if point in seen or point in blocked:
                    continue
                if not self._open(skeleton, point, frame, width, height):
                    continue
                score = self.score(skeleton, current, point, seen, blocked, heading, frame)
                if best is None or score > best[0]:
                    best = (score, point)
        return None if best is None else best[1]

    def score(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        start: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
    ) -> float:
        height, width = skeleton.shape
        end = self.end_point(skeleton, start, seen | {current}, blocked, heading, frame)
        vx, vy = end[0] - current[0], end[1] - current[1]
        length = math.hypot(vx, vy) or 1.0
        heading_len = math.hypot(heading[0], heading[1]) or 1.0
        return (heading[0] * vx + heading[1] * vy) / (heading_len * length)

    def end_point(
        self,
        skeleton: np.ndarray,
        start: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
        width: int | None = None,
        height: int | None = None,
    ) -> tuple[int, int]:
        if height is None or width is None:
            height, width = skeleton.shape
        current = start
        local = (float(start[0]), float(start[1]))
        visited = set(seen)
        visited.add(start)
        for _step in range(CORNER_SPAN_PX):
            choice = None
            best = None
            for dx, dy in _STEPS:
                point = (current[0] + dx, current[1] + dy)
                if point in visited or point in blocked or not self._open(skeleton, point, frame, width, height):
                    continue
                score = heading[0] * dx + heading[1] * dy
                if best is None or score > best:
                    best = score
                    choice = point
            if choice is None:
                break
            visited.add(choice)
            current = choice
            local = (float(choice[0]), float(choice[1]))
        return (int(local[0]), int(local[1]))

    def _open(
        self,
        skeleton: np.ndarray,
        point: tuple[int, int],
        frame: Frame,
        width: int,
        height: int,
    ) -> bool:
        x, y = point
        if not (0 <= x < width and 0 <= y < height and skeleton[y, x]):
            return False
        left = frame.left_x(float(y)) + 1
        right = frame.right_x(float(y)) - 1
        top = frame.top_y(float(x)) + 1
        bottom = frame.bottom_y(float(x)) - 1
        return left <= x <= right and top <= y <= bottom
