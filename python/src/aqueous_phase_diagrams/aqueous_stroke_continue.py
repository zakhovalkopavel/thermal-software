"""Continue a freezing walk onto a stroke the guide clearer removed.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any, Callable

import numpy as np
from scipy import ndimage

from aqueous_phase_diagrams.aqueous_stroke_ahead import AqueousStrokeAhead
from aqueous_phase_diagrams.aqueous_stroke_bridge import AqueousStrokeBridge
from aqueous_phase_diagrams.constants.aqueous_curves import CLOSE_RADIUS_PX, SALT_JOIN_PX
from source_extract.diagrams.detection.skeletonizer import skeletonize
from source_extract.diagrams.models.frame import Frame

Walk = Callable[..., list[tuple[float, float]]]
Clear = Callable[..., None]


class AqueousStrokeContinue:
    """Raw-stroke continuation after the guide walk stops."""

    def extend(
        self,
        mask: np.ndarray,
        path: list[tuple[float, float]],
        frame: Frame,
        words: list[dict[str, Any]],
        blocked: set[tuple[int, int]],
        walk: Walk,
        clear_frame: Clear,
        clear_words: Callable[[np.ndarray, list[dict[str, Any]]], None],
    ) -> list[tuple[float, float]]:
        raw = np.array(mask, dtype=bool, copy=True)
        clear_frame(raw, frame)
        clear_words(raw, words, frame)
        span = 2 * CLOSE_RADIUS_PX + 1
        raw = ndimage.binary_closing(raw, structure=np.ones((span, span), dtype=bool))
        skeleton = skeletonize(raw)
        held = set(blocked) | AqueousStrokeBridge().halo(path)
        start = self._start(skeleton, path, held)
        if start is None:
            return path
        extra = walk(
            skeleton,
            start,
            frame,
            held,
            join=True,
            heading=AqueousStrokeAhead().heading(path),
        )
        if len(extra) < 2:
            return path
        return path + extra

    def _start(
        self,
        skeleton: np.ndarray,
        path: list[tuple[float, float]],
        blocked: set[tuple[int, int]],
    ) -> tuple[float, float] | None:
        height, width = skeleton.shape
        end = path[-1]
        ex, ey = int(round(end[0])), int(round(end[1]))
        lowest = ey >= max(point[1] for point in path) - 2
        best: tuple[tuple[float, float], tuple[float, float]] | None = None
        y0, y1 = max(0, ey - SALT_JOIN_PX), min(height, ey + SALT_JOIN_PX + 1)
        x0, x1 = max(0, ex - SALT_JOIN_PX), min(width, ex + SALT_JOIN_PX + 1)
        ys, xs = np.nonzero(skeleton[y0:y1, x0:x1])
        for y, x in zip(ys.tolist(), xs.tolist()):
            point = (x0 + x, y0 + y)
            if point in blocked:
                continue
            gap = ((point[0] - ex) ** 2 + (point[1] - ey) ** 2) ** 0.5
            if gap > SALT_JOIN_PX:
                continue
            rise = ey - point[1]
            rank = (-rise, gap) if lowest else (gap, 0)
            if best is None or rank < best[0]:
                best = (rank, (float(point[0]), float(point[1])))
        return None if best is None else best[1]
