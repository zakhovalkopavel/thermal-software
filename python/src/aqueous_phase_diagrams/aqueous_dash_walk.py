"""Continue a boiling stroke across the printed dashes.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import math

import numpy as np
from scipy import ndimage

from aqueous_phase_diagrams.constants.aqueous_curves import (
    DASH_GAP_PX,
    DASH_MAX_SIDE_PX,
    DASH_MIN_SIDE_PX,
)


class AqueousDashWalk:
    """Dash centres that continue a stroke past its solid end."""

    def extend(
        self,
        mask: np.ndarray,
        path: list[tuple[float, float]],
    ) -> list[tuple[float, float]]:
        if len(path) < 2:
            return path
        end = path[-1]
        heading = (path[-1][0] - path[-2][0], path[-1][1] - path[-2][1])
        return path + self._centers(mask, end, heading)

    def _centers(
        self,
        mask: np.ndarray,
        end: tuple[float, float],
        heading: tuple[float, float],
    ) -> list[tuple[float, float]]:
        labels, count = ndimage.label(mask)
        found: list[tuple[float, float, float]] = []
        for index in range(1, count + 1):
            ys, xs = np.nonzero(labels == index)
            if len(xs) == 0:
                continue
            side = max(int(xs.max() - xs.min()), int(ys.max() - ys.min())) + 1
            if side < DASH_MIN_SIDE_PX or side > DASH_MAX_SIDE_PX:
                continue
            cx, cy = float(xs.mean()), float(ys.mean())
            ahead = (cx - end[0]) * heading[0] + (cy - end[1]) * heading[1]
            if ahead <= 0:
                continue
            found.append((ahead, cx, cy))
        found.sort()
        chosen: list[tuple[float, float]] = []
        cursor = end
        for _ahead, cx, cy in found:
            if math.hypot(cx - cursor[0], cy - cursor[1]) > DASH_GAP_PX:
                continue
            chosen.append((cx, cy))
            cursor = (cx, cy)
        return chosen
