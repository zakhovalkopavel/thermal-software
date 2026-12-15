"""Handbook temperature ticks keep an even scale and a signed label."""

from __future__ import annotations

from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_axis_ticks import HandbookAxisTicks
from aqueous_phase_diagrams.handbook_axis_words import HandbookAxisWords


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
