"""
phase_diagrams.builders.binary_liquidus_builder — One liquidus branch from a traced stroke or a label span.
"""
from __future__ import annotations

from source_extract.diagrams.constants.curve_fit import CURVE_FIT
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve
from source_extract.diagrams.models.review_item import ReviewItem
from source_extract.diagrams.tracing.curve_constructor import construct_curve
from source_extract.diagrams.tracing.printed_stroke_offset import line_thickness, outside_edge_offset

from aqueous_phase_diagrams.aqueous_water_axis import AqueousWaterAxis
from aqueous_phase_diagrams.composition_bounds import CompositionBounds


def build_fitted_liquidus(
    pixels: list[tuple[float, float]],
    calibration: BinaryCalibration,
    start: tuple[float, float],
    end: tuple[float, float],
    label: str,
    pin_start: tuple[float, float] | None = None,
    pin_end: tuple[float, float] | None = None,
    mask=None,
    origin: tuple[float, float] = (0.0, 0.0),
) -> tuple[ConstructedCurve, list[ReviewItem]]:
    """Fit one branch. A span outside one printed-line thickness is a review item."""
    bounds = CompositionBounds()
    start = bounds.pair(start[0], start[1])
    end = bounds.pair(end[0], end[1])
    curve = construct_curve(pixels, calibration, start, end, mask, origin)
    if pin_start is not None or pin_end is not None:
        curve = AqueousWaterAxis().pin_curve(curve, pixels, calibration, pin_start, pin_end)
    curve = bounds.apply(curve, pixels, calibration)
    thickness = line_thickness(pixels, mask, origin)
    limit = float(CURVE_FIT["preferOffsetThickness"]) * thickness
    worst = 0.0
    for fit in curve.fits:
        worst = max(worst, outside_edge_offset(fit, pixels, calibration, mask, origin))
    review: list[ReviewItem] = []
    if worst > limit:
        review.append(ReviewItem(
            "fit-deviation",
            label,
            f"fitted curve stays {worst:.1f} px outside the printed stroke",
        ))
    return curve, review


def fit_liquidus_segments(
    spans: list[tuple],
    calibration: BinaryCalibration,
    mask=None,
) -> tuple[ConstructedCurve, list[ReviewItem]]:
    """Fit each configured segment, then join them at the shared invariant."""
    pieces: list[ConstructedCurve] = []
    review: list[ReviewItem] = []
    for pixels, start, end, label, pin_start, pin_end in spans:
        curve, items = build_fitted_liquidus(
            pixels, calibration, start, end, label, pin_start, pin_end, mask,
        )
        pieces.append(curve)
        review.extend(items)
    return _join_curves(pieces), review


def _join_curves(pieces: list[ConstructedCurve]) -> ConstructedCurve:
    points: list[list[float]] = []
    fits: list[dict] = []
    display: list[tuple[float, float]] = []
    anchors: list[tuple[float, float]] = []
    deviation = 0.0
    manual = False
    for piece in pieces:
        deviation = max(deviation, piece.max_deviation_px)
        manual = manual or piece.manual
        fits.extend(piece.fits)
        if points and piece.points and _same_point(points[-1], piece.points[0]):
            points.extend(piece.points[1:])
            anchors.extend(piece.anchor_pixels[1:])
            display.extend(piece.display_pixels[1:] if piece.display_pixels else [])
            continue
        points.extend(piece.points)
        anchors.extend(piece.anchor_pixels)
        display.extend(piece.display_pixels)
    return ConstructedCurve(
        points=points,
        fits=fits,
        display_pixels=display,
        anchor_pixels=anchors,
        max_deviation_px=deviation,
        manual=manual,
    )


def _same_point(left: list[float], right: list[float]) -> bool:
    return abs(float(left[0]) - float(right[0])) <= 1e-6 and abs(float(left[1]) - float(right[1])) <= 1e-6
