"""Pin the water ends of freezing and boiling onto the 100% H2O axis.

When that axis is the plot edge, pure water freezes at 0 °C and boils at
100 °C. Both points sit on the temperature axis. A composition offset that
leaves the edge away from 100% H2O keeps the digitized end.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from source_extract.diagrams.constants.curve_fit import CURVE_FIT
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve
from source_extract.diagrams.models.frame import Frame
from source_extract.diagrams.tracing.curve_segment_fitter import evaluate_fit, fit_curve_segment

from aqueous_phase_diagrams.constants.water_axis import (
    BOILING_NEAR_C,
    BOILING_T_C,
    FREEZING_T_C,
    ICE_PHASE,
    WATER_AXIS_WT,
    WATER_END_PHASES,
    WATER_FORMULA,
)


class AqueousWaterAxis:
    """Water-end composition and the axis point used by Analyze."""

    def composition(self, components: list[str], x_component: str) -> float | None:
        """x value of 100% H2O, or None when the diagram is not a water binary."""
        names = [str(name) for name in components]
        if WATER_FORMULA not in names:
            return None
        if str(x_component) == WATER_FORMULA:
            return 100.0
        return 0.0

    def on_axis(self, calibration: BinaryCalibration, frame: Frame, water_wt: float) -> bool:
        """True when a vertical plot edge sits at 100% H2O."""
        corners = frame.corners()
        left = calibration.to_data(*corners["bottomLeft"])[0]
        right = calibration.to_data(*corners["bottomRight"])[0]
        return min(abs(left - water_wt), abs(right - water_wt)) <= WATER_AXIS_WT

    def pinned_end(
        self,
        phase: str,
        temperature: float,
        water_wt: float | None,
        on_axis: bool,
    ) -> tuple[float, float] | None:
        """Pinned ``(wt%, °C)`` for a water end-member, or None to keep the scan."""
        if not on_axis or water_wt is None or phase not in WATER_END_PHASES:
            return None
        if phase == ICE_PHASE:
            return water_wt, FREEZING_T_C
        if abs(float(temperature) - BOILING_T_C) <= BOILING_NEAR_C:
            return water_wt, BOILING_T_C
        return water_wt, round(float(temperature), 1)

    def curve_pin(
        self,
        ref_id: str,
        water_wt: float | None,
        on_axis: bool,
        temperature: float,
    ) -> tuple[float, float] | None:
        """Pinned curve end for ``end:ice`` or ``end:boiling``."""
        if not ref_id.startswith("end:"):
            return None
        return self.pinned_end(ref_id[4:], temperature, water_wt, on_axis)

    def pin_curve(
        self,
        curve: ConstructedCurve,
        pixels: list[tuple[float, float]],
        calibration: BinaryCalibration,
        pin_start: tuple[float, float] | None,
        pin_end: tuple[float, float] | None,
    ) -> ConstructedCurve:
        """Move a water end onto the axis and refit the span that meets it."""
        if not curve.points or (pin_start is None and pin_end is None):
            return curve
        points = [list(point) for point in curve.points]
        fits = list(curve.fits)
        stroke = list(pixels)
        if pin_start is not None:
            points[0] = self._point(pin_start)
            stroke = self._join(stroke, calibration.to_pixel(*pin_start), start=True)
        if pin_end is not None:
            points[-1] = self._point(pin_end)
            stroke = self._join(stroke, calibration.to_pixel(*pin_end), start=False)
        if len(points) > 1 and fits:
            if pin_start is not None:
                fits[0] = self._refit(stroke, points[0], points[1], calibration, from_start=True)
            if pin_end is not None:
                fits[-1] = self._refit(stroke, points[-2], points[-1], calibration, from_start=False)
        display: list[tuple[float, float]] = []
        deviation = 0.0
        for fit in fits:
            deviation = max(deviation, float(fit["maxDeviation_px"]))
            piece = evaluate_fit(fit, calibration)
            display.extend(piece if not display else piece[1:])
        return ConstructedCurve(
            points=points,
            fits=fits,
            display_pixels=display,
            anchor_pixels=[calibration.to_pixel(point[0], point[1]) for point in points],
            max_deviation_px=deviation,
            manual=curve.manual,
        )

    def _point(self, value: tuple[float, float]) -> list[float]:
        return [round(float(value[0]), 1), round(float(value[1]), 1)]

    def _join(
        self,
        stroke: list[tuple[float, float]],
        pixel: tuple[float, float],
        *,
        start: bool,
    ) -> list[tuple[float, float]]:
        if not stroke:
            return [pixel]
        edge = stroke[0] if start else stroke[-1]
        if self._gap(edge, pixel) <= 0.5:
            return stroke
        return [pixel, *stroke] if start else [*stroke, pixel]

    def _refit(
        self,
        stroke: list[tuple[float, float]],
        start: list[float],
        end: list[float],
        calibration: BinaryCalibration,
        *,
        from_start: bool,
    ) -> dict:
        if len(stroke) < 2:
            span = [calibration.to_pixel(start[0], start[1]), calibration.to_pixel(end[0], end[1])]
        else:
            target = calibration.to_pixel(end[0], end[1]) if from_start else calibration.to_pixel(start[0], start[1])
            index = min(range(len(stroke)), key=lambda i: self._gap(stroke[i], target))
            span = stroke[: index + 1] if from_start else stroke[index:]
            if len(span) < 2:
                span = [calibration.to_pixel(start[0], start[1]), calibration.to_pixel(end[0], end[1])]
        return fit_curve_segment(
            span,
            (start[0], start[1]),
            (end[0], end[1]),
            calibration,
            max_degree=int(CURVE_FIT["maxAutoDegree"]),
        )

    def _gap(self, first: tuple[float, float], second: tuple[float, float]) -> float:
        return float(((first[0] - second[0]) ** 2 + (first[1] - second[1]) ** 2) ** 0.5)
