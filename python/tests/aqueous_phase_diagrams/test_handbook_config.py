"""Handbook configs use printed labels on the diagram crop."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from aqueous_phase_diagrams.aqueous_config_writer import AqueousConfigWriter
from aqueous_phase_diagrams.handbook_axis_ends import HandbookAxisEnds
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop
from aqueous_phase_diagrams.handbook_salt_match import HandbookSaltMatch


def test_caption_number_keeps_a_trailing_comma() -> None:
    words = [
        {"text": "Рис.", "left": 200.0, "top": 400.0, "width": 60.0, "height": 24.0},
        {"text": "304,", "left": 270.0, "top": 400.0, "width": 48.0, "height": 24.0},
    ]
    assert HandbookAxisLabels().claimed_figures(words) == {304}


def test_claimed_caption_of_another_figure_is_not_hidden_by_a_note() -> None:
    words = [
        {"text": "Рис.", "left": 200.0, "top": 400.0, "width": 60.0, "height": 24.0},
        {"text": "305.", "left": 270.0, "top": 400.0, "width": 48.0, "height": 24.0},
        {"text": "306", "left": 40.0, "top": 520.0, "width": 36.0, "height": 20.0},
    ]
    crop = HandbookDiagramCrop()
    crop._labels.words = lambda _image: words  # type: ignore[method-assign]
    image = np.full((8, 8), 255, dtype=np.uint8)
    assert crop.names_other_figure(image, 306) is True
    assert crop.names_other_figure(image, 305) is False


def test_salt_match_names_the_printed_formula() -> None:
    words = ["TlIO3,", "г/л", "Рис.", "221."]
    match = HandbookSaltMatch()
    assert match.other_formula(words, "Y(IO3)3", ["Y(IO3)3", "TlIO3"]) == "TlIO3"
    assert match.other_formula(["Gd2(SO4)3"], "U(SO4)2", ["U(SO4)2", "Gd2(SO4)3"]) == "Gd2(SO4)3"
    assert match.other_formula(["KNO2,", "%"], "KNO2", ["KNO2", "NaNO2"]) is None
    assert match.score(["KNOs,", "%"], "KNO3") >= 0.78
    assert match.other_formula(["Na2SO4"], "KNO3", ["KNO3", "Na2SO4"]) == "Na2SO4"


def test_axis_end_ignores_a_label_outside_the_printed_scale() -> None:
    corners = {
        "bottomLeft": (100.0, 400.0),
        "bottomRight": (500.0, 400.0),
    }
    pairs = [(180.0, 20.0), (260.0, 40.0), (340.0, 60.0), (420.0, 80.0)]
    words = [
        {"text": "405", "left": 96.0, "top": 412.0, "width": 28.0, "height": 16.0},
        {"text": "100", "left": 488.0, "top": 412.0, "width": 28.0, "height": 16.0},
    ]
    HandbookAxisEnds().check(words, corners, pairs)


def test_axis_end_rejects_a_printed_end_that_disagrees() -> None:
    corners = {
        "bottomLeft": (100.0, 400.0),
        "bottomRight": (500.0, 400.0),
    }
    pairs = [(180.0, 20.0), (260.0, 40.0), (340.0, 60.0), (420.0, 80.0)]
    words = [{"text": "40", "left": 96.0, "top": 412.0, "width": 20.0, "height": 16.0}]
    try:
        HandbookAxisEnds().check(words, corners, pairs)
    except ValueError as exc:
        assert "not linear" in str(exc)
    else:
        raise AssertionError("printed end 40 must reject the fitted scale")


def test_config_uses_the_crop_frame_when_the_caption_is_missing(tmp_path: Path) -> None:
    image = Image.new("L", (520, 520), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((60, 50, 460, 430), outline=0, width=3)
    for x in (140, 220, 300, 380):
        draw.line((x, 418, x, 430), fill=0, width=2)
    for y in (130, 210, 290, 370):
        draw.line((60, y, 72, y), fill=0, width=2)
    crops = tmp_path / "crops"
    crops.mkdir()
    image.save(crops / "TlClO4-H2O.png")
    work = tmp_path / "work"
    candidate = work / "candidates" / "TlClO4-H2O.json"
    candidate.parent.mkdir(parents=True)
    candidate.write_text(
        json.dumps(
            {
                "system": "TlClO4-H2O",
                "components": ["H2O", "TlClO4"],
                "source": {"figure": "Fig. 191"},
            }
        ),
        encoding="utf-8",
    )
    words = [
        {"text": "20", "left": 132.0, "top": 440.0, "width": 18.0, "height": 14.0},
        {"text": "40", "left": 212.0, "top": 440.0, "width": 18.0, "height": 14.0},
        {"text": "60", "left": 292.0, "top": 440.0, "width": 18.0, "height": 14.0},
        {"text": "80", "left": 372.0, "top": 440.0, "width": 18.0, "height": 14.0},
        {"text": "80", "left": 28.0, "top": 122.0, "width": 18.0, "height": 14.0},
        {"text": "60", "left": 28.0, "top": 202.0, "width": 18.0, "height": 14.0},
        {"text": "40", "left": 28.0, "top": 282.0, "width": 18.0, "height": 14.0},
        {"text": "20", "left": 28.0, "top": 362.0, "width": 18.0, "height": 14.0},
    ]
    config = AqueousConfigWriter(
        crop_dir=crops,
        work_dir=work,
        dataset_dir=tmp_path / "dataset",
        read_words=lambda _image: words,
        formulas=["TlClO4"],
    ).build("TlClO4-H2O")
    assert config["axes"]["x"]["ticks"] == [20.0, 40.0, 60.0, 80.0]
    assert config["axes"]["y"]["ticks"] == [80.0, 60.0, 40.0, 20.0]
    assert HandbookAxisLabels().caption_points(words, 191) == []
