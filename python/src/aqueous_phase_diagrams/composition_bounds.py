"""Place a binary composition that leaves the axis back on 0% or 100%.

The temperature of that point stays as read. A value already inside
0–100 wt% is left unchanged.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from source_extract.diagrams.constants.curve_fit import CURVE_FIT
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve
from source_extract.diagrams.tracing.curve_segment_fitter import evaluate_fit, fit_curve_segment

_LOW_WT = 0.0
_HIGH_WT = 100.0


class CompositionBounds:
    """wt% of the x component, restricted to the composition axis."""

    def project(self, value: float) -> float:
        """``value`` when it is inside the axis, otherwise 0 or 100."""
        number = float(value)
        if _LOW_WT <= number <= _HIGH_WT:
            return number
        bounded = min(_HIGH_WT, max(_LOW_WT, number))
        return round(bounded, 1)

    def pair(self, wt: float, temperature: float) -> tuple[float, float]:
        """``(wt%, °C)`` with the composition on the axis."""
        return self.project(wt), temperature

    def apply(
        self,
        curve: ConstructedCurve,
        pixels: list[tuple[float, float]],
        calibration: BinaryCalibration,
    ) -> ConstructedCurve:
        """Move anchors that leave the axis onto it and refit the spans that meet them."""
        if not curve.points:
            return curve
        original = [(float(point[0]), float(point[1])) for point in curve.points]
        points = [[self.project(wt), temperature] for wt, temperature in original]
        if all(abs(points[index][0] - original[index][0]) <= 1e-9 for index in range(len(points))):
            return curve
        fits = [dict(fit) for fit in curve.fits]
        if len(fits) == len(points) - 1:
            for index in range(len(points) - 1):
                if (
                    abs(points[index][0] - original[index][0]) <= 1e-9
                    and abs(points[index + 1][0] - original[index + 1][0]) <= 1e-9
                ):
                    continue
                fits[index] = self._refit(
                    pixels,
                    original[index],
                    original[index + 1],
                    points[index],
                    points[index + 1],
                    calibration,
                )
        display: list[tuple[float, float]] = []
        deviation = 0.0
        for fit in fits:
            deviation = max(deviation, float(fit.get("maxDeviation_px") or 0.0))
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

    def _refit(
        self,
        stroke: list[tuple[float, float]],
        original_start: tuple[float, float],
        original_end: tuple[float, float],
        start: list[float],
        end: list[float],
        calibration: BinaryCalibration,
    ) -> dict:
        span = self._slice(stroke, original_start, original_end, calibration)
        return fit_curve_segment(
            span,
            (start[0], start[1]),
            (end[0], end[1]),
            calibration,
            max_degree=int(CURVE_FIT["maxAutoDegree"]),
        )

    def _slice(
        self,
        stroke: list[tuple[float, float]],
        start: tuple[float, float],
        end: tuple[float, float],
        calibration: BinaryCalibration,
    ) -> list[tuple[float, float]]:
        start_px = calibration.to_pixel(start[0], start[1])
        end_px = calibration.to_pixel(end[0], end[1])
        if len(stroke) < 2:
            return [start_px, end_px]
        first = min(range(len(stroke)), key=lambda index: self._gap(stroke[index], start_px))
        last = min(range(len(stroke)), key=lambda index: self._gap(stroke[index], end_px))
        if last < first:
            first, last = last, first
        span = stroke[first : last + 1]
        if len(span) < 2:
            return [start_px, end_px]
        return span

    def _gap(self, first: tuple[float, float], second: tuple[float, float]) -> float:
        return float(((first[0] - second[0]) ** 2 + (first[1] - second[1]) ** 2) ** 0.5)
