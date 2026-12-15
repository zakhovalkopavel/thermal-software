"""Water freezing and boiling ends sit on the 100% H2O axis."""

from __future__ import annotations

from source_extract.diagrams.models.axis_calibration import AxisCalibration
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.models.constructed_curve import ConstructedCurve
from source_extract.diagrams.models.frame import Frame

from aqueous_phase_diagrams.aqueous_water_axis import AqueousWaterAxis


def _calibration() -> BinaryCalibration:
    return BinaryCalibration(
        x=AxisCalibration([0.0, 50.0], [100.0, 600.0]),
        y=AxisCalibration([120.0, 0.0], [80.0, 680.0]),
        bottom_slope=0.0,
        left_slope=0.0,
        ref_px=100.0,
        ref_py=680.0,
    )


def _frame(left: float, right: float) -> Frame:
    return Frame(
        top=(80.0, 0.0),
        bottom=(680.0, 0.0),
        left=(left, 0.0),
        right=(right, 0.0),
    )


def test_salt_axis_at_zero_is_the_water_axis() -> None:
    axis = AqueousWaterAxis()
    water_wt = axis.composition(["H2O", "NaCl"], "NaCl")
    assert water_wt == 0.0
    assert axis.on_axis(_calibration(), _frame(100.0, 600.0), water_wt)


def test_offset_composition_axis_is_not_the_water_axis() -> None:
    axis = AqueousWaterAxis()
    water_wt = axis.composition(["H2O", "NaCl"], "NaCl")
    cal = BinaryCalibration(
        x=AxisCalibration([40.0, 80.0], [100.0, 500.0]),
        y=AxisCalibration([120.0, 0.0], [80.0, 680.0]),
        bottom_slope=0.0,
        left_slope=0.0,
        ref_px=100.0,
        ref_py=680.0,
    )
    assert water_wt is not None
    assert not axis.on_axis(cal, _frame(100.0, 500.0), water_wt)
    assert axis.pinned_end("ice", 0.0, water_wt, False) is None
    assert axis.pinned_end("boiling", 96.0, water_wt, False) is None


def test_water_ends_pin_to_freezing_and_boiling_on_the_axis() -> None:
    axis = AqueousWaterAxis()
    assert axis.pinned_end("ice", 10.3, 0.0, True) == (0.0, 0.0)
    assert axis.pinned_end("boiling", 96.0, 0.0, True) == (0.0, 100.0)
    assert axis.pinned_end("boiling", 180.0, 0.0, True) == (0.0, 180.0)
    assert axis.composition(["H2O", "NaCl"], "H2O") == 100.0


def test_pinned_curve_starts_on_the_water_axis() -> None:
    cal = _calibration()
    stroke = [cal.to_pixel(wt, 0.0 - 0.4 * wt) for wt in (0.6, 4.0, 8.0, 12.0, 16.0, 20.0)]
    curve = ConstructedCurve(
        points=[[0.6, 10.3], [20.0, -8.0]],
        fits=[{
            "kind": "explicit",
            "variable": "wt",
            "degree": 1,
            "coefficients": [10.0, -0.9],
            "from": [0.6, 10.3],
            "to": [20.0, -8.0],
            "maxDeviation_px": 4.0,
        }],
    )
    pinned = AqueousWaterAxis().pin_curve(curve, stroke, cal, (0.0, 0.0), None)
    assert pinned.points[0] == [0.0, 0.0]
    assert pinned.points[-1] == [20.0, -8.0]
    assert pinned.fits[0]["from"] == [0.0, 0.0]
