"""
phase_diagrams.builders.binary_liquidus_builder — One liquidus branch from a traced stroke or a label span.
"""
from __future__ import annotations

from source_extract.diagrams.constants.curve_fit import CURVE_FIT
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve
from source_extract.diagrams.models.review_item import ReviewItem
from source_extract.diagrams.tracing.curve_constructor import construct_curve

from aqueous_phase_diagrams.aqueous_water_axis import AqueousWaterAxis


def build_fitted_liquidus(
    pixels: list[tuple[float, float]],
    calibration: BinaryCalibration,
    start: tuple[float, float],
    end: tuple[float, float],
    label: str,
    pin_start: tuple[float, float] | None = None,
    pin_end: tuple[float, float] | None = None,
) -> tuple[ConstructedCurve, list[ReviewItem]]:
    """Fit one branch. A span above the pixel tolerance is a review item."""
    curve = construct_curve(pixels, calibration, start, end)
    if pin_start is not None or pin_end is not None:
        curve = AqueousWaterAxis().pin_curve(curve, pixels, calibration, pin_start, pin_end)
    review: list[ReviewItem] = []
    if curve.max_deviation_px > float(CURVE_FIT["tolerancePx"]):
        review.append(ReviewItem(
            "fit-deviation",
            label,
            f"stroke stays {curve.max_deviation_px:.1f} px from the fitted curve",
        ))
    return curve, review
