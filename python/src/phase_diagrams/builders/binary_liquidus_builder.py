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
    curve = construct_curve(pixels, calibration, start, end, mask, origin)
    if pin_start is not None or pin_end is not None:
        curve = AqueousWaterAxis().pin_curve(curve, pixels, calibration, pin_start, pin_end)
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
