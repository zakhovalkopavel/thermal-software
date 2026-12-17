"""Stroke anchors, degree-minimizing fits, and the aqueous binary build."""
from __future__ import annotations

import numpy as np

import pd_helpers
from source_extract.diagrams.builders.binary_calibrator import calibrate_binary
from source_extract.diagrams.config.diagram_config import DiagramConfig
from source_extract.diagrams.constants.curve_fit import CURVE_FIT
from source_extract.diagrams.detection.ink_mask import ink_mask
from source_extract.diagrams.models.axis_calibration import AxisCalibration
from source_extract.diagrams.models.binary_calibration import BinaryCalibration
from source_extract.diagrams.tracing.critical_point_finder import find_critical_points
from source_extract.diagrams.tracing.curve_constructor import construct_curve, construct_manual_curve
from source_extract.diagrams.tracing.curve_point_extract import extract_curve_points
from phase_diagrams.builders.binary_liquidus_builder import fit_liquidus_segments
from phase_diagrams.builders.binary_system_builder import build_binary_system


def _calibration() -> BinaryCalibration:
    return BinaryCalibration(
        x=AxisCalibration([0.0, 50.0], [100.0, 600.0]),
        y=AxisCalibration([200.0, 0.0], [100.0, 1100.0]),
        bottom_slope=0.0,
        left_slope=0.0,
        ref_px=100.0,
        ref_py=1100.0,
    )


def _pixels(cal: BinaryCalibration, samples: list[tuple[float, float]]) -> list[tuple[float, float]]:
    return [cal.to_pixel(wt, temp) for wt, temp in samples]


def test_automatic_fit_stops_at_a_quadratic():
    assert CURVE_FIT["maxAutoDegree"] == 4
    assert CURVE_FIT["preferredDegree"] == 2
    assert CURVE_FIT["refineRounds"] == 0
    cal = _calibration()
    stroke = _pixels(cal, [(w, 40.0 + 0.04 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)])
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert all(fit["degree"] <= CURVE_FIT["maxAutoDegree"] for fit in built.fits)


def test_a_quadratic_within_one_line_thickness_stays_degree_two():
    cal = _calibration()
    stroke = _pixels(cal, [(w, 40.0 + 0.04 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)])
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert built.fits[0]["degree"] == 2


def test_a_bowed_span_keeps_the_quadratic_when_the_line_leaves_the_stroke():
    cal = _calibration()
    samples = [(w, 20.0 + 0.08 * w + 0.012 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)]
    stroke = _pixels(cal, samples)
    mask = np.zeros((1200, 700), dtype=bool)
    for px, py in stroke:
        ix, iy = int(round(px)), int(round(py))
        mask[max(0, iy - 4) : iy + 5, max(0, ix - 4) : ix + 5] = True
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]), mask)
    assert built.fits[0]["degree"] == 2


def test_a_centre_peak_does_not_raise_the_quadratic():
    cal = _calibration()
    stroke = _pixels(cal, [(w, 40.0 + 0.04 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)])
    peaked = list(stroke)
    mid = len(peaked) // 2
    peaked[mid] = (peaked[mid][0], peaked[mid][1] + 18.0)
    built = construct_curve(peaked, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert all(fit["degree"] <= CURVE_FIT["preferredDegree"] for fit in built.fits)


def test_a_parabola_is_one_quadratic_between_its_ends():
    cal = _calibration()
    stroke = _pixels(cal, [(w, 40.0 + 0.04 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)])
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert len(built.points) == 2
    assert len(built.fits) == 1
    assert built.fits[0]["kind"] == "explicit"
    assert built.fits[0]["degree"] == 2
    assert built.max_deviation_px <= 2.5


def test_an_s_curve_splits_at_its_inflection():
    cal = _calibration()
    stroke = _pixels(
        cal,
        [(w, 70.0 + 18.0 * np.sin((w - 25.0) / 10.0)) for w in np.linspace(5.0, 45.0, 160)],
    )
    critical = find_critical_points(stroke)
    assert len(critical) >= 3
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert len(built.fits) == len(built.points) - 1
    assert len(built.points) >= 3
    assert all(fit["degree"] <= CURVE_FIT["maxAutoDegree"] for fit in built.fits)


def test_a_corner_is_an_anchor():
    cal = _calibration()
    left = [(float(x), 400.0) for x in range(120, 280, 4)]
    right = [(280.0, float(y)) for y in range(400, 620, 4)]
    stroke = left + right[1:]
    critical = find_critical_points(stroke)
    assert any(abs(stroke[i][0] - 280.0) < 20 and abs(stroke[i][1] - 400.0) < 20 for i in critical)


def test_a_returning_stroke_uses_a_parametric_fit():
    cal = _calibration()
    stroke = []
    for t in np.linspace(0.2, 2.0 * np.pi - 0.2, 140):
        stroke.append(cal.to_pixel(25.0 + 10.0 * np.cos(t), 80.0 + 25.0 * np.sin(t)))
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert len(built.points) > 2
    assert all(fit["kind"] in ("explicit", "parametric") for fit in built.fits)
    assert all(fit["degree"] <= CURVE_FIT["maxAutoDegree"] for fit in built.fits)


def test_a_manual_polyline_fits_each_clicked_span_at_most_cubically():
    cal = _calibration()
    built = construct_manual_curve([(0.0, 10.0), (10.0, 20.0), (20.0, 15.0)], cal)
    assert built.points == [[0.0, 10.0], [10.0, 20.0], [20.0, 15.0]]
    assert len(built.fits) == 2
    assert all(fit["degree"] <= 3 for fit in built.fits)
    assert built.manual


def test_a_reversing_detour_is_replaced_by_the_curve_between_the_marks():
    mask = np.zeros((80, 160), dtype=bool)
    curve = [(float(x), 40.0) for x in range(10, 141)]
    for x, y in curve:
        mask[int(y), int(x)] = True
    detour = curve[:40] + [(float(x), 20.0) for x in range(49, 20, -1)] + [(float(x), 40.0) for x in range(21, 141)]
    for x, y in detour:
        mask[int(y), int(x)] = True
    extracted = extract_curve_points(mask, detour, [detour[0], detour[-1]])
    assert extracted[0][0] < extracted[-1][0]
    assert max(abs(point[1] - 40.0) for point in extracted) <= 2.5
    assert all(extracted[i][0] <= extracted[i + 1][0] + 0.5 for i in range(len(extracted) - 1))


def test_a_knee_splits_when_the_quadratic_leaves_the_stroke():
    cal = _calibration()
    samples = []
    for w in np.linspace(2.0, 42.0, 220):
        samples.append((float(w), 96.0 + 0.004 * (w - 2.0) ** 2))
    for w in np.linspace(42.0, 48.5, 80):
        samples.append((float(w), 102.4 + 1.7 * (w - 42.0) ** 1.35))
    stroke = _pixels(cal, samples)
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), cal.to_data(*stroke[-1]))
    assert len(built.points) >= 2
    assert len(built.fits) == len(built.points) - 1
    assert all(fit["degree"] <= CURVE_FIT["maxAutoDegree"] for fit in built.fits)


def test_a_label_away_from_the_drawn_end_is_not_a_curve_anchor():
    cal = _calibration()
    stroke = _pixels(cal, [(w, 40.0 + 0.04 * (w - 25.0) ** 2) for w in np.linspace(5.0, 45.0, 80)])
    drawn_end = cal.to_data(*stroke[-1])
    built = construct_curve(stroke, cal, cal.to_data(*stroke[0]), (45.0, 10.0))
    assert built.points[-1] != [45.0, 10.0]
    assert abs(built.points[-1][0] - drawn_end[0]) <= 0.2
    assert abs(built.points[-1][1] - drawn_end[1]) <= 0.2
    assert len(built.fits) == len(built.points) - 1
    assert built.max_deviation_px <= 2.5


def test_an_axis_walk_starts_where_the_curve_leaves_the_axis():
    cal = _calibration()
    axis = [cal.to_pixel(0.0, temp) for temp in np.linspace(0.0, 10.0, 40)]
    curve = _pixels(cal, [(w, 10.0 + 0.4 * w) for w in np.linspace(0.2, 20.0, 60)])
    stroke = axis + curve
    built = construct_curve(stroke, cal, (0.0, 0.0), cal.to_data(*stroke[-1]))
    start_px = cal.to_pixel(built.points[0][0], built.points[0][1])
    crossing = axis[-1]
    assert abs(start_px[1] - crossing[1]) <= 12.0
    assert abs(start_px[0] - crossing[0]) <= 12.0
    assert abs(start_px[1] - axis[0][1]) > 30.0
    assert built.points[0] != [0.0, 0.0]


def test_a_flat_segment_keeps_both_invariant_ends():
    cal = _calibration()
    rise = _pixels(cal, [(w, 20.0 + 2.0 * w) for w in np.linspace(10.0, 40.0, 40)])
    flat = [cal.to_pixel(40.0, 100.0), cal.to_pixel(80.0, 100.0)]
    finish = _pixels(cal, [(w, 100.0 + (w - 80.0)) for w in np.linspace(80.0, 95.0, 20)])
    spans = [
        (rise, (10.0, 40.0), (40.0, 100.0), "rise", (10.0, 40.0), (40.0, 100.0)),
        (flat, (40.0, 100.0), (80.0, 100.0), "flat", (40.0, 100.0), (80.0, 100.0)),
        (finish, (80.0, 100.0), (95.0, 115.0), "end", (80.0, 100.0), (95.0, 115.0)),
    ]
    curve, _review = fit_liquidus_segments(spans, cal, None)
    assert any(abs(point[0] - 40.0) <= 0.2 and abs(point[1] - 100.0) <= 0.2 for point in curve.points)
    assert any(abs(point[0] - 80.0) <= 0.2 and abs(point[1] - 100.0) <= 0.2 for point in curve.points)
    assert len(curve.fits) == len(curve.points) - 1


def test_a_binary_config_fits_curves_unless_opted_out():
    assert DiagramConfig.from_dict(pd_helpers.binary_config_dict(), name="test").curve_fit
    opted_out = pd_helpers.binary_config_dict()
    opted_out["curveFit"] = False
    assert not DiagramConfig.from_dict(opted_out, name="test").curve_fit


def test_curve_fit_extract_stores_anchors_and_fits(binary_image):
    data = pd_helpers.binary_config_dict()
    data["curveFit"] = True
    config = DiagramConfig.from_dict(data, name="test")
    mask = ink_mask(binary_image)
    result = calibrate_binary(mask, config)
    extraction = build_binary_system(config, binary_image, mask, result, None, {"compounds": []}, (1200, 1000))
    left = extraction.system["liquidus"][0]
    assert abs(left["points"][0][1] - 1800) <= 1.0
    assert abs(left["points"][0][0]) <= 1.0
    assert abs(left["points"][-1][1] - 1500) <= 1.0
    assert abs(left["points"][-1][0] - 40.0) <= 1.0
    assert left["fits"]
    assert len(left["fits"]) == len(left["points"]) - 1
    assert extraction.sampled
