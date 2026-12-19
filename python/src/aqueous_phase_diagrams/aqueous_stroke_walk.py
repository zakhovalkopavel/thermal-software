"""Walk the printed freezing and boiling strokes of a water-salt crop.

Axis guides and label ink are removed first. The walk stays on the
skeleton of the remaining strokes.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import math
from typing import Any

import numpy as np

from aqueous_phase_diagrams.aqueous_boiling_dashes import AqueousBoilingDashes
from aqueous_phase_diagrams.aqueous_dash_walk import AqueousDashWalk
from aqueous_phase_diagrams.aqueous_stroke_ahead import AqueousStrokeAhead
from aqueous_phase_diagrams.aqueous_stroke_bridge import AqueousStrokeBridge
from aqueous_phase_diagrams.aqueous_stroke_continue import AqueousStrokeContinue
from aqueous_phase_diagrams.aqueous_stroke_mask import AqueousStrokeMask
from scipy import ndimage

from aqueous_phase_diagrams.constants.aqueous_curves import (
    AXIS_BAND_PX,
    BOIL_BAND_PX,
    BOIL_POINTER_DY_PX,
    CLOSE_RADIUS_PX,
    CORNER_DEG,
    CORNER_SPAN_PX,
    MIN_STROKE_PX,
    START_CLUSTER_PX,
    WAYPOINT_STEP_PX,
)
from source_extract.diagrams.detection.axis_pointer_mask import clear_axis_pointers
from source_extract.diagrams.detection.horizontal_line_detector import detect_horizontal_lines
from source_extract.diagrams.detection.skeletonizer import skeletonize
from source_extract.diagrams.detection.vertical_line_detector import detect_vertical_lines
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.frame import Frame

_STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))


class AqueousStrokeWalk:
    """Left-axis starts and the stroke paths that leave them."""

    def paths(
        self,
        mask: np.ndarray,
        frame: Frame,
        calibration: BinaryCalibration,
        words: list[dict[str, Any]],
        allow_boiling: bool | None = None,
    ) -> tuple[list[tuple[float, float]], list[tuple[float, float]] | None]:
        """Freezing path, and the boiling path when an upper stroke leaves the axis.

        ``allow_boiling=False`` skips boiling (handbook index says none).
        ``None`` keeps stroke detection, then drops pointer-like guides.
        """
        guide = self._guide_mask(mask, frame, calibration, words)
        skeleton = skeletonize(guide)
        starts = [
            start
            for start in self._axis_starts(skeleton, frame)
            if self._stroke_span(self._walk(skeleton, start, frame, set())) >= MIN_STROKE_PX
        ]
        if not starts:
            raise ValueError("no freezing stroke leaves the temperature axis")
        boiling = None
        boiling_start = None
        blocked: set[tuple[int, int]] = set()
        if allow_boiling is not False:
            boiling_start = self._boiling_start(starts, skeleton, frame)
            if boiling_start is not None:
                boiling = self._walk(
                    skeleton,
                    boiling_start,
                    frame,
                    blocked,
                    join=False,
                    limit_y=boiling_start[1] + BOIL_BAND_PX,
                    hold_y=True,
                )
                boiling = AqueousDashWalk().extend(guide, boiling)
            if boiling is None or len(boiling) < MIN_STROKE_PX:
                boiling = AqueousBoilingDashes().path(guide, frame, max(point[1] for point in starts))
            boiling = self._real_boiling(boiling)
            if boiling:
                blocked = {(int(round(x)), int(round(y))) for x, y in boiling[:-1]}
        freezing_start = max(
            (start for start in starts if start != boiling_start),
            key=lambda point: point[1],
            default=None,
        )
        if freezing_start is None:
            raise ValueError("no freezing stroke leaves the temperature axis")
        freezing = self._walk(skeleton, freezing_start, frame, blocked, join=True)
        freezing = AqueousStrokeContinue().extend(
            mask,
            freezing,
            frame,
            words,
            blocked,
            self._walk,
            self._clear_frame,
            self._clear_words,
        )
        freezing = self._until_boiling(freezing, boiling)
        if boiling:
            boiling = AqueousBoilingDashes().to_junction(boiling, freezing[-1])
        if len(freezing) < MIN_STROKE_PX:
            raise ValueError("no freezing stroke leaves the temperature axis")
        return freezing, boiling

    def _real_boiling(
        self,
        boiling: list[tuple[float, float]] | None,
    ) -> list[tuple[float, float]] | None:
        """Drop a flat axis-pointer mistaken for boiling."""
        if boiling is None or len(boiling) < MIN_STROKE_PX:
            return None
        ys = [point[1] for point in boiling]
        if max(ys) - min(ys) <= BOIL_POINTER_DY_PX:
            return None
        return boiling

    def segments(self, path: list[tuple[float, float]]) -> list[list[tuple[float, float]]]:
        """Split one stroke at corners. Each piece keeps the shared junction pixel."""
        if len(path) < 2:
            return [path]
        cuts = [0]
        for index in range(CORNER_SPAN_PX, len(path) - CORNER_SPAN_PX):
            if self._turn(path, index) < CORNER_DEG or self._turns_briefly(path, index):
                continue
            if index - cuts[-1] >= MIN_STROKE_PX:
                cuts.append(index)
        cuts.append(len(path) - 1)
        pieces: list[list[tuple[float, float]]] = []
        for start, end in zip(cuts, cuts[1:]):
            piece = path[start : end + 1]
            if len(piece) >= 2:
                pieces.append(piece)
        return pieces or [path]

    def _guide_mask(
        self,
        mask: np.ndarray,
        frame: Frame,
        calibration: BinaryCalibration,
        words: list[dict[str, Any]],
    ) -> np.ndarray:
        horizontals = detect_horizontal_lines(mask, frame, calibration)
        verticals = detect_vertical_lines(mask, frame, calibration)
        guide = clear_axis_pointers(
            mask,
            frame,
            horizontals,
            verticals,
            calibration.bottom_slope,
            calibration.left_slope,
        )
        self._clear_frame(guide, frame)
        self._clear_words(guide, words, frame)
        span = 2 * CLOSE_RADIUS_PX + 1
        return ndimage.binary_closing(guide, structure=np.ones((span, span), dtype=bool))

    def _clear_frame(self, mask: np.ndarray, frame: Frame) -> None:
        AqueousStrokeMask().clear_frame(mask, frame)

    def _clear_words(self, mask: np.ndarray, words: list[dict[str, Any]], frame: Frame) -> None:
        AqueousStrokeMask().clear_words(mask, words, frame)

    def _keep_stroke(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        choice: tuple[int, int] | None,
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
        path: list[tuple[float, float]],
    ) -> tuple[int, int] | None:
        ahead_walk = AqueousStrokeAhead()
        if ahead_walk.rising_right(path):
            return ahead_walk.rise_step(skeleton, current, choice, seen, blocked, frame, path)
        ahead = ahead_walk.next_point(skeleton, current, seen, blocked, heading, frame)
        if ahead is None:
            return choice
        if choice is None:
            return ahead
        if self._leaves_bottom(path, current, choice, ahead, skeleton, seen, blocked, heading, frame):
            return ahead
        ahead_score = AqueousStrokeAhead().score(skeleton, current, ahead, seen, blocked, heading, frame)
        choice_score = AqueousStrokeAhead().score(skeleton, current, choice, seen, blocked, heading, frame)
        if ahead_score > choice_score + 0.01:
            choice = ahead
            choice_score = ahead_score
        if choice_score < 0.75:
            bridged = AqueousStrokeBridge().ahead_point(skeleton, path, seen, blocked, heading, frame)
            if bridged is not None:
                bridge_score = AqueousStrokeAhead().score(
                    skeleton, current, bridged, seen, blocked, heading, frame
                )
                if bridge_score > choice_score + 0.01:
                    return bridged
        return choice

    def _leaves_bottom(
        self,
        path: list[tuple[float, float]],
        current: tuple[int, int],
        choice: tuple[int, int],
        ahead: tuple[int, int],
        skeleton: np.ndarray,
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
    ) -> bool:
        if current[1] < max(point[1] for point in path) - 2:
            return False
        flat = AqueousStrokeAhead().end_point(skeleton, choice, seen | {current}, blocked, heading, frame)
        rise = AqueousStrokeAhead().end_point(skeleton, ahead, seen | {current}, blocked, heading, frame)
        return abs(flat[1] - current[1]) <= 3 and rise[1] < current[1] - 3

    def _stroke_span(self, path: list[tuple[float, float]]) -> float:
        """Longest axis extent of the stroke.

        Nearly horizontal ice or boiling curves (e.g. Na₂CO₃) have little
        vertical travel; reject only stubs that are short in both directions.
        """
        if len(path) < MIN_STROKE_PX:
            return 0.0
        xs = [point[0] for point in path]
        ys = [point[1] for point in path]
        return max(max(xs) - min(xs), max(ys) - min(ys))

    def _until_boiling(
        self,
        freezing: list[tuple[float, float]],
        boiling: list[tuple[float, float]] | None,
    ) -> list[tuple[float, float]]:
        if not boiling or len(freezing) < 2:
            return freezing
        end = boiling[-1]
        index = min(
            range(len(freezing)),
            key=lambda item: (freezing[item][0] - end[0]) ** 2 + (freezing[item][1] - end[1]) ** 2,
        )
        gap = ((freezing[index][0] - end[0]) ** 2 + (freezing[index][1] - end[1]) ** 2) ** 0.5
        if gap > WAYPOINT_STEP_PX or index < len(freezing) // 2:
            return freezing
        return freezing[: index + 1]

    def _axis_starts(self, skeleton: np.ndarray, frame: Frame) -> list[tuple[float, float]]:
        height, width = skeleton.shape
        found: list[tuple[float, float]] = []
        ys, xs = np.nonzero(skeleton)
        for y, x in zip(ys.tolist(), xs.tolist()):
            left = frame.left_x(float(y))
            if x < left + 2 or x > left + AXIS_BAND_PX:
                continue
            if not self._leaves_axis(skeleton, x, y, width, height):
                continue
            found.append((float(x), float(y)))
        return self._cluster(found)

    def _leaves_axis(self, skeleton: np.ndarray, x: int, y: int, width: int, height: int) -> bool:
        for dx, dy in _STEPS:
            nx, ny = x + dx, y + dy
            if 0 <= nx < width and 0 <= ny < height and skeleton[ny, nx] and nx > x:
                return True
        return False

    def _cluster(self, points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        ordered = sorted(points, key=lambda point: point[1])
        groups: list[list[tuple[float, float]]] = []
        for point in ordered:
            if groups and abs(point[1] - groups[-1][-1][1]) <= START_CLUSTER_PX:
                groups[-1].append(point)
            else:
                groups.append([point])
        return [max(group, key=lambda point: point[0]) for group in groups]

    def _boiling_start(
        self,
        starts: list[tuple[float, float]],
        skeleton: np.ndarray,
        frame: Frame,
    ) -> tuple[float, float] | None:
        if len(starts) < 2:
            return None
        upper = min(starts, key=lambda point: point[1])
        lower = max(starts, key=lambda point: point[1])
        if lower[1] - upper[1] < MIN_STROKE_PX:
            return None
        path = self._walk(skeleton, upper, frame, set(), limit_y=upper[1] + BOIL_BAND_PX, hold_y=True)
        if len(path) < MIN_STROKE_PX:
            return None
        median_y = sorted(point[1] for point in path)[len(path) // 2]
        if median_y >= lower[1] - START_CLUSTER_PX:
            return None
        return upper

    def _walk(
        self,
        skeleton: np.ndarray,
        start: tuple[float, float],
        frame: Frame,
        blocked: set[tuple[int, int]],
        join: bool = False,
        limit_y: float | None = None,
        hold_y: bool = False,
        heading: tuple[float, float] | None = None,
    ) -> list[tuple[float, float]]:
        height, width = skeleton.shape
        current = (int(round(start[0])), int(round(start[1])))
        path = [(float(current[0]), float(current[1]))]
        seen = {current}
        heading = heading or (1.0, 0.0)
        while True:
            choice = self._next(
                skeleton, current, seen, blocked, heading, frame, width, height, limit_y, hold_y
            )
            if join:
                choice = self._keep_stroke(skeleton, current, choice, seen, blocked, heading, frame, path)
            if choice is None and join:
                choice = AqueousStrokeBridge().next_point(skeleton, path, seen, blocked, frame)
                if (
                    choice is not None
                    and AqueousStrokeAhead().rising_right(path)
                    and (choice[0] < path[-1][0] or choice[1] > path[-1][1])
                ):
                    choice = None
            if choice is None:
                break
            heading = (float(choice[0] - current[0]), float(choice[1] - current[1]))
            if heading == (0.0, 0.0):
                heading = (1.0, 0.0)
            current = choice
            seen.add(current)
            path.append((float(current[0]), float(current[1])))
            if len(path) > width + height:
                break
        return path

    def _next(
        self,
        skeleton: np.ndarray,
        current: tuple[int, int],
        seen: set[tuple[int, int]],
        blocked: set[tuple[int, int]],
        heading: tuple[float, float],
        frame: Frame,
        width: int,
        height: int,
        limit_y: float | None,
        hold_y: bool,
    ) -> tuple[int, int] | None:
        best: tuple[float, tuple[int, int]] | None = None
        for dx, dy in _STEPS:
            nx, ny = current[0] + dx, current[1] + dy
            point = (nx, ny)
            if point in seen or point in blocked:
                continue
            if not (0 <= nx < width and 0 <= ny < height and skeleton[ny, nx]):
                continue
            if not self._inside(frame, nx, ny):
                continue
            if limit_y is not None and ny > limit_y:
                continue
            if hold_y and ny > current[1]:
                continue
            score = heading[0] * dx + heading[1] * dy
            if best is None or score > best[0]:
                best = (score, point)
        return None if best is None else best[1]

    def _inside(self, frame: Frame, x: int, y: int) -> bool:
        left = frame.left_x(float(y)) + 1
        right = frame.right_x(float(y)) - 1
        top = frame.top_y(float(x)) + 1
        bottom = frame.bottom_y(float(x)) - 1
        return left <= x <= right and top <= y <= bottom

    def _turns_briefly(self, path: list[tuple[float, float]], index: int) -> bool:
        if index < WAYPOINT_STEP_PX or index + WAYPOINT_STEP_PX >= len(path):
            return False
        return self._turn(path, index, WAYPOINT_STEP_PX) < CORNER_DEG

    def _turn(
        self,
        path: list[tuple[float, float]],
        index: int,
        span: int = CORNER_SPAN_PX,
    ) -> float:
        before = path[index - span]
        here = path[index]
        after = path[index + span]
        first = math.atan2(here[1] - before[1], here[0] - before[0])
        second = math.atan2(after[1] - here[1], after[0] - here[0])
        delta = abs(second - first)
        if delta > math.pi:
            delta = 2 * math.pi - delta
        return math.degrees(delta)
