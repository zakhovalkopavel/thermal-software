"""Composition ticks stay inside 0–100 wt%, and a point past the axis moves onto it."""

from __future__ import annotations

from source_extract.diagrams.models.axis_calibration import AxisCalibration
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve

from aqueous_phase_diagrams.composition_bounds import CompositionBounds
from aqueous_phase_diagrams.handbook_composition_scale import HandbookCompositionScale


def test_glued_composition_and_a_clipped_zero_stay_on_a_mass_percent_scale() -> None:
    scale = HandbookCompositionScale()
    # Na2WO4: page OCR glues 40/50/60 into 405066; the tick windows read 40 and 50.
    tungstate = scale.choose([
        [(640.0, 40.0), (768.1, 50.0)],
        [(255.4, 10.0), (768.1, 405066.0)],
    ])
    assert [value for _pixel, value in tungstate] == [10.0, 40.0, 50.0]
    # Na2HAsO4: the tick window clips 20 down to 0.
    arsenate = scale.choose([
        [(343.5, 0.0), (558.5, 40.0)],
        [(343.5, 20.0), (558.5, 40.0)],
    ])
    assert [value for _pixel, value in arsenate] == [20.0, 40.0]


def test_misread_ninety_loses_to_the_even_step() -> None:
    """Na3PO4: the strip reads 90 where the tick window and the 10% step read 40."""
    scale = HandbookCompositionScale()
    chosen = scale.choose([
        [(604.8, 30.0), (765.5, 40.0)],
        [(445.0, 20.0), (765.5, 90.0)],
    ])
    assert [value for _pixel, value in chosen] == [20.0, 30.0, 40.0]


def test_even_ticks_repair_a_clipped_two() -> None:
    """(NH4)2SeO3: 2, 40, 60, 80 on one pixel step is 20, 40, 60, 80."""
    chosen = HandbookCompositionScale().choose([
        [(289.0, 2.0), (447.0, 40.0), (605.5, 60.0), (764.7, 80.0), (803.0, 80.0)],
    ])
    assert [value for _pixel, value in chosen] == [20.0, 40.0, 60.0, 80.0]


def test_a_short_real_scale_is_kept() -> None:
    scale = HandbookCompositionScale()
    assert [value for _pixel, value in scale.choose([[(279.2, 0.0), (599.2, 3.0)]])] == [0.0, 3.0]
    assert [value for _pixel, value in scale.choose([[(284.5, 2.0), (441.1, 4.0)]])] == [2.0, 4.0]
    assert [value for _pixel, value in scale.choose([[(120.0, 0.0), (280.0, 20.0), (440.0, 40.0)]])] == [
        0.0,
        20.0,
        40.0,
    ]


def test_a_point_past_the_axis_keeps_its_temperature() -> None:
    bounds = CompositionBounds()
    assert bounds.pair(-1.2, -31.3) == (0.0, -31.3)
    assert bounds.pair(105.2, 234.0) == (100.0, 234.0)
    assert bounds.pair(38.2, 12.0) == (38.2, 12.0)
    calibration = BinaryCalibration(
        x=AxisCalibration([0.0, 50.0], [100.0, 600.0]),
        y=AxisCalibration([120.0, 0.0], [80.0, 680.0]),
        bottom_slope=0.0,
        left_slope=0.0,
        ref_px=100.0,
        ref_py=680.0,
    )
    stroke = [calibration.to_pixel(wt, 10.0) for wt in (0.0, 4.0, 8.0, 12.0, 20.0)]
    curve = ConstructedCurve(
        points=[[-0.7, 8.1], [20.0, 40.0]],
        fits=[{
            "kind": "explicit",
            "variable": "wt",
            "degree": 1,
            "coefficients": [8.0, 1.6],
            "from": [-0.7, 8.1],
            "to": [20.0, 40.0],
            "maxDeviation_px": 1.0,
        }],
    )
    placed = bounds.apply(curve, stroke, calibration)
    assert placed.points[0] == [0.0, 8.1]
    assert placed.points[1] == [20.0, 40.0]
    assert placed.fits[0]["from"][0] == 0.0
    assert placed.fits[0]["to"][0] == 20.0
