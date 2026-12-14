"""Build a boiling path from the printed dashes when the stroke is dashed.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import math

import numpy as np
from scipy import ndimage

from aqueous_phase_diagrams.constants.aqueous_curves import (
    BOIL_AXIS_PX,
    BOIL_DASH_GAP_PX,
    BOIL_DASH_SIDE_PX,
    DASH_MIN_SIDE_PX,
    MIN_STROKE_PX,
    STROKE_WOBBLE_PX,
    WAYPOINT_STEP_PX,
)
from source_extract.diagrams.models.frame import Frame


class AqueousBoilingDashes:
    """Dashed boiling stroke from the temperature axis to its salt end."""

    def path(self, mask: np.ndarray, frame: Frame, below_y: float) -> list[tuple[float, float]] | None:
        dashes = self._dashes(mask, frame, below_y)
        if len(dashes) < 2:
            return None
        start = min(dashes, key=lambda point: point[0])
        if start[0] - frame.left_x(start[1]) > BOIL_AXIS_PX:
            return None
        chain = [start]
        unused = [point for point in dashes if point != start]
        while unused:
            cursor = chain[-1]
            heading = self._heading(chain)
            nxt = self._next(cursor, heading, unused)
            if nxt is None:
                break
            chain.append(nxt)
            unused.remove(nxt)
        if len(chain) < 2 or chain[-1][0] - chain[0][0] < MIN_STROKE_PX:
            return None
        return [self._axis_cross(frame, chain[0], chain[1])] + chain

    def to_junction(
        self,
        path: list[tuple[float, float]],
        junction: tuple[float, float],
    ) -> list[tuple[float, float]]:
        """End a boiling path at the freezing junction when those strokes meet."""
        path = self._before_junction(path, junction)
        if len(path) < 2:
            return path
        end = path[-1]
        gap = math.hypot(junction[0] - end[0], junction[1] - end[1])
        if gap <= STROKE_WOBBLE_PX or gap > BOIL_DASH_GAP_PX or junction[0] <= end[0]:
            return path
        return path + [junction]

    def _before_junction(
        self,
        path: list[tuple[float, float]],
        junction: tuple[float, float],
    ) -> list[tuple[float, float]]:
        if len(path) < 2:
            return path
        index = min(
            range(len(path)),
            key=lambda item: (path[item][0] - junction[0]) ** 2 + (path[item][1] - junction[1]) ** 2,
        )
        gap = math.hypot(path[index][0] - junction[0], path[index][1] - junction[1])
        if gap > WAYPOINT_STEP_PX or index < len(path) // 2 or index >= len(path) - 1:
            return path
        return path[: index + 1]

    def _dashes(self, mask: np.ndarray, frame: Frame, below_y: float) -> list[tuple[float, float]]:
        labels, count = ndimage.label(mask)
        found: list[tuple[float, float]] = []
        for index in range(1, count + 1):
            ys, xs = np.nonzero(labels == index)
            if len(xs) == 0:
                continue
            side = max(int(xs.max() - xs.min()), int(ys.max() - ys.min())) + 1
            if side < DASH_MIN_SIDE_PX or side > BOIL_DASH_SIDE_PX:
                continue
            cx, cy = float(xs.mean()), float(ys.mean())
            if cy >= below_y - MIN_STROKE_PX:
                continue
            if not (frame.left_x(cy) < cx < frame.right_x(cy) and frame.top_y(cx) < cy < frame.bottom_y(cx)):
                continue
            found.append((cx, cy))
        return found

    def _heading(self, chain: list[tuple[float, float]]) -> tuple[float, float]:
        if len(chain) < 2:
            return (1.0, -0.3)
        return (chain[-1][0] - chain[-2][0], chain[-1][1] - chain[-2][1])

    def _next(
        self,
        cursor: tuple[float, float],
        heading: tuple[float, float],
        unused: list[tuple[float, float]],
    ) -> tuple[float, float] | None:
        best: tuple[float, tuple[float, float]] | None = None
        for point in unused:
            gap = math.hypot(point[0] - cursor[0], point[1] - cursor[1])
            ahead = (point[0] - cursor[0]) * heading[0] + (point[1] - cursor[1]) * heading[1]
            if gap > BOIL_DASH_GAP_PX or ahead <= 0:
                continue
            if best is None or gap < best[0]:
                best = (gap, point)
        return None if best is None else best[1]

    def _axis_cross(
        self,
        frame: Frame,
        first: tuple[float, float],
        second: tuple[float, float],
    ) -> tuple[float, float]:
        dx = second[0] - first[0]
        dy = second[1] - first[1]
        if abs(dx) < 1:
            return (frame.left_x(first[1]), first[1])
        left = frame.left_x(first[1])
        y = first[1] + dy * (left - first[0]) / dx
        return (frame.left_x(y), y)
