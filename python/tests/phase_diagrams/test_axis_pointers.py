"""axisPointers: H/V guides are axis marks, not invariant isotherms."""
from __future__ import annotations

import pd_helpers
from phase_diagrams.builders.binary_system_builder import build_binary_system
from source_extract.diagrams.builders.binary_calibrator import calibrate_binary
from source_extract.diagrams.config.diagram_config import DiagramConfig
from source_extract.diagrams.detection.axis_pointer_mask import clear_axis_pointers
from source_extract.diagrams.detection.ink_mask import ink_mask


def test_clear_axis_pointers_removes_long_guides():
    image = pd_helpers.draw_binary()
    row = int(pd_helpers.t_to_py(1600))
    image[row, 150:1050] = 0
    col = int(pd_helpers.wt_to_px(55))
    image[200:800, col] = 0
    mask = ink_mask(image)
    config = DiagramConfig.from_dict(pd_helpers.binary_config_dict(), name="ts")
    result = calibrate_binary(mask, config)
    cleared = clear_axis_pointers(mask, result.frame)
    assert int(cleared.sum()) < int(mask.sum())
    assert cleared[row, 400:900].sum() < mask[row, 400:900].sum() * 0.2


def test_clear_axis_pointers_keeps_a_sloped_curve():
    image = pd_helpers.draw_binary()
    # A boiling-like stroke: solid, locally flat, then rising. Slope exceeds a guide.
    points = [(200 + i, 420 - i // 8) for i in range(240)]
    for x, y in points:
        image[y - 1:y + 2, x] = 0
    mask = ink_mask(image)
    config = DiagramConfig.from_dict(pd_helpers.binary_config_dict(), name="ts")
    result = calibrate_binary(mask, config)
    cleared = clear_axis_pointers(mask, result.frame, horizontal_slope=result.calibration.bottom_slope)
    kept = sum(1 for x, y in points if cleared[y, x])
    assert kept > len(points) * 0.8


def test_build_with_axis_pointers_uses_seeds_not_isotherms(binary_image):
    data = pd_helpers.binary_config_dict()
    data["axisPointers"] = True
    config = DiagramConfig.from_dict(data, name="ts")
    mask = ink_mask(binary_image)
    result = calibrate_binary(mask, config)
    extraction = build_binary_system(
        config, binary_image, mask, result, None, {"compounds": []}, (1200, 1000)
    )
    assert any("axisPointers" in line for line in extraction.log)
    assert not any(
        item.kind == "label-drawing" and "no invariant line" in item.message
        for item in extraction.review
    )
