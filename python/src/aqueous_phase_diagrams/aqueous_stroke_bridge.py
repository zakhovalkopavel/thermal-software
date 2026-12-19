"""Join a freezing walk to the next long stroke across a short printed gap.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import math

import numpy as np
from scipy import ndimage

from aqueous_phase_diagrams.constants.aqueous_curves import BRIDGE_PX, MIN_STROKE_PX
from source_extract.diagrams.models.frame import Frame

_TAIL_PX = 24
_HALO_PX = 6


class AqueousStrokeBridge:
    """Nearest long unused stroke beside the end of a stalled walk."""

    def halo(self, path: list[tuple[float, float]]) -> set[tuple[int, int]]:
        marked: set[tuple[int, int]] = set()
        for px, py in path[:-1]:
            x, y = int(round(px)), int(round(py))
            for dy in range(-_HALO_PX, _HALO_PX + 1):
                for dx in range(-_HALO_PX, _HALO_PX + 1):
                    marked.add((x + dx, y + dy))
        return marked

    def ahead_point(
        self,
        skeleton: np.ndarray,
        path: list[tuple[float, float]],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
    ) -> tuple[int, int] | None:
        from aqueous_phase_diagrams.aqueous_stroke_ahead import AqueousStrokeAhead

        current = (int(round(path[-1][0])), int(round(path[-1][1])))
        best: tuple[float, tuple[int, int]] | None = None
        height, width = skeleton.shape
        for dy in range(-BRIDGE_PX, BRIDGE_PX + 1):
            for dx in range(-BRIDGE_PX, BRIDGE_PX + 1):
                gap = math.hypot(dx, dy)
                if gap < 2 or gap > BRIDGE_PX:
                    continue
                point = (current[0] + dx, current[1] + dy)
                if point in seen or point in blocked:
                    continue
                if not (0 <= point[0] < width and 0 <= point[1] < height and skeleton[point[1], point[0]]):
                    continue
                if not self._inside(frame, point[0], point[1]):
                    continue
                score = AqueousStrokeAhead().score(skeleton, current, point, seen, blocked, heading, frame)
                if best is None or score > best[0]:
                    best = (score, point)
        if best is None or best[0] < 0.75:
            return None
        return best[1]

    def next_point(
        self,
        skeleton: np.ndarray,
        path: list[tuple[float, float]],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        frame: Frame,
    ) -> tuple[int, int] | None:
        labels, count = ndimage.label(skeleton, structure=np.ones((3, 3), dtype=int))
        sizes = np.bincount(labels.ravel())
        height, width = skeleton.shape
        best: tuple[float, tuple[int, int]] | None = None
        for px, py in path[-_TAIL_PX:]:
            origin = (int(round(px)), int(round(py)))
            y0 = max(0, origin[1] - BRIDGE_PX)
            y1 = min(height, origin[1] + BRIDGE_PX + 1)
            x0 = max(0, origin[0] - BRIDGE_PX)
            x1 = min(width, origin[0] + BRIDGE_PX + 1)
            ys, xs = np.nonzero(labels[y0:y1, x0:x1])
            for y, x in zip(ys.tolist(), xs.tolist()):
                nx, ny = x0 + x, y0 + y
                point = (nx, ny)
                gap = math.hypot(nx - origin[0], ny - origin[1])
                if gap < 2 or gap > BRIDGE_PX or point in seen or point in blocked:
                    continue
                label = int(labels[ny, nx])
                if label == 0 or label > count or int(sizes[label]) < MIN_STROKE_PX:
                    continue
                if not self._inside(frame, nx, ny):
                    continue
                if best is None or gap < best[0]:
                    best = (gap, point)
        return None if best is None else best[1]

    def _inside(self, frame: Frame, x: int, y: int) -> bool:
        left = frame.left_x(float(y)) + 1
        right = frame.right_x(float(y)) - 1
        top = frame.top_y(float(x)) + 1
        bottom = frame.bottom_y(float(x)) - 1
        return left <= x <= right and top <= y <= bottom
