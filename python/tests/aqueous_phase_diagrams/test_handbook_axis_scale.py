"""Handbook temperature ticks keep an even scale and a signed label."""

from __future__ import annotations

from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_axis_number import HandbookAxisNumber
from aqueous_phase_diagrams.handbook_axis_ticks import HandbookAxisTicks
from aqueous_phase_diagrams.handbook_axis_words import HandbookAxisWords


def test_axis_number_strips_leading_ocr_junk() -> None:
    assert HandbookAxisNumber.parse("‘100") == 100.0
    assert HandbookAxisNumber.parse("‚60") == 60.0
    assert HandbookAxisNumber.parse("-20") == -20.0


def test_split_minus_joins_the_following_number() -> None:
    words = [
        {"text": "-", "left": 52.0, "top": 1260.0, "width": 8.0, "height": 10.0},
        {"text": "20", "left": 68.0, "top": 1256.0, "width": 18.0, "height": 12.0},
        {"text": "0", "left": 90.0, "top": 1102.0, "width": 12.0, "height": 12.0},
    ]
    signed = HandbookAxisWords().signed(words)
    texts = sorted(str(word["text"]) for word in signed)
    assert texts == ["-20", "0"]


def test_false_tick_between_two_labels_is_dropped() -> None:
    ticks = [166.0, 482.0, 640.0, 799.0, 956.0, 1043.6, 1114.5]
    kept = HandbookAxisTicks().even(ticks)
    assert 1043.6 not in kept
    assert 1114.5 in kept
    assert 956.0 in kept


def test_x_ticks_fall_back_to_top_edge_without_labels() -> None:
    ticks = {"bottom": [], "top": [200.0, 360.0, 520.0]}
    corners = {
        "topLeft": (100.0, 40.0),
        "topRight": (700.0, 40.0),
        "bottomLeft": (100.0, 900.0),
        "bottomRight": (700.0, 900.0),
    }
    kept = HandbookAxisTicks().along_x(ticks, corners, [], HandbookAxisNumber.parse)
    assert kept == [200.0, 360.0, 520.0]


def test_x_ticks_prefer_bottom_labels_over_top_edge() -> None:
    ticks = {"bottom": [], "top": [200.0, 360.0, 520.0]}
    corners = {
        "topLeft": (100.0, 40.0),
        "topRight": (700.0, 40.0),
        "bottomLeft": (120.0, 900.0),
        "bottomRight": (680.0, 900.0),
    }
    words = [
        {"text": "0", "left": 114.0, "top": 920.0, "width": 12.0, "height": 12.0},
        {"text": "20", "left": 270.0, "top": 920.0, "width": 16.0, "height": 12.0},
        {"text": "40", "left": 430.0, "top": 920.0, "width": 16.0, "height": 12.0},
    ]
    kept = HandbookAxisTicks().along_x(ticks, corners, words, HandbookAxisNumber.parse)
    assert len(kept) == 3
    assert kept[0] == 120.0
    assert kept[1] == 278.0


def test_label_takes_the_nearest_tick() -> None:
    words = [
        {"text": "120", "left": 60.0, "top": 155.0, "width": 24.0, "height": 12.0},
        {"text": "100", "left": 60.0, "top": 316.0, "width": 24.0, "height": 12.0},
        {"text": "80", "left": 70.0, "top": 470.0, "width": 16.0, "height": 12.0},
    ]
    corners = {
        "topLeft": (122.0, 50.0),
        "topRight": (688.0, 50.0),
        "bottomLeft": (130.0, 1348.0),
        "bottomRight": (690.0, 1348.0),
    }
    ticks = {"bottom": [289.0, 450.0], "left": [123.0, 166.3, 323.6, 482.8]}
    # x needs two increasing labels; give the bottom axis its own pair.
    words += [
        {"text": "20", "left": 280.0, "top": 1360.0, "width": 16.0, "height": 12.0},
        {"text": "40", "left": 442.0, "top": 1360.0, "width": 16.0, "height": 12.0},
    ]
    _x, y_values = HandbookAxisLabels().axis_ticks(words, corners, ticks)
    assert y_values[0] == 120.0


def test_zero_matched_to_a_short_gap_leaves_the_scale() -> None:
    pairs = [
        (166.0, 120.0),
        (482.0, 80.0),
        (640.0, 60.0),
        (799.0, 40.0),
        (956.0, 20.0),
        (1043.6, 0.0),
    ]
    kept = HandbookAxisTicks().consistent(pairs)
    values = [value for _pixel, value in kept]
    assert 0.0 not in values
    assert values[:2] == [120.0, 80.0]


def test_off_grid_x_label_is_dropped() -> None:
    """Ca(NO2)2: bottom OCR reads 65 instead of 60 on a 20-step mass-% scale."""
    words = [
        {"text": "0", "left": 114.0, "top": 920.0, "width": 12.0, "height": 12.0},
        {"text": "20", "left": 270.0, "top": 920.0, "width": 16.0, "height": 12.0},
        {"text": "40", "left": 430.0, "top": 920.0, "width": 16.0, "height": 12.0},
        {"text": "65", "left": 590.0, "top": 920.0, "width": 16.0, "height": 12.0},
        {"text": "100", "left": 60.0, "top": 100.0, "width": 24.0, "height": 12.0},
        {"text": "0", "left": 70.0, "top": 880.0, "width": 12.0, "height": 12.0},
    ]
    corners = {
        "topLeft": (120.0, 80.0),
        "topRight": (700.0, 80.0),
        "bottomLeft": (120.0, 900.0),
        "bottomRight": (700.0, 900.0),
    }
    ticks = {
        "bottom": [120.0, 278.0, 438.0, 598.0],
        "left": [100.0, 880.0],
    }
    x_ticks, _y = HandbookAxisLabels().axis_ticks(words, corners, ticks)
    assert x_ticks == [0.0, 20.0, 40.0]


def test_duplicate_zero_from_misread_isotherm_is_dropped() -> None:
    """KBr: −20 on a full-width line OCR'd as 0 sits near the true 0 tick."""
    words = [
        {"text": "‘100", "left": 60.0, "top": 200.0, "width": 28.0, "height": 12.0},
        {"text": "80", "left": 70.0, "top": 356.0, "width": 16.0, "height": 12.0},
        {"text": "60", "left": 70.0, "top": 512.0, "width": 16.0, "height": 12.0},
        {"text": "40", "left": 70.0, "top": 668.0, "width": 16.0, "height": 12.0},
        {"text": "20", "left": 70.0, "top": 824.0, "width": 16.0, "height": 12.0},
        {"text": "0", "left": 84.0, "top": 980.0, "width": 12.0, "height": 12.0},
        {"text": "0", "left": 72.0, "top": 1084.0, "width": 12.0, "height": 12.0},
        {"text": "20", "left": 280.0, "top": 1160.0, "width": 16.0, "height": 12.0},
        {"text": "40", "left": 440.0, "top": 1160.0, "width": 16.0, "height": 12.0},
    ]
    corners = {
        "topLeft": (122.0, 50.0),
        "topRight": (600.0, 50.0),
        "bottomLeft": (126.0, 1148.0),
        "bottomRight": (598.0, 1148.0),
    }
    ticks = {
        "bottom": [284.0, 440.0],
        "left": [206.0, 362.0, 518.0, 674.0, 830.0, 986.0, 1090.0],
    }
    _x, y_values = HandbookAxisLabels().axis_ticks(words, corners, ticks)
    assert y_values == [100.0, 80.0, 60.0, 40.0, 20.0, 0.0]
