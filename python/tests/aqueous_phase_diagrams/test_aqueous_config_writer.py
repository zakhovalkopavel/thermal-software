"""A missing water-salt config is built from the plate frame and axis labels."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from aqueous_phase_diagrams.aqueous_config_writer import AqueousConfigWriter
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop
from aqueous_phase_diagrams.handbook_frame_finder import HandbookFrameFinder
from source_extract.diagrams.detection.ink_mask import ink_mask


def _plate() -> np.ndarray:
    image = Image.new("L", (900, 700), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((120, 80, 720, 520), outline=0, width=3)
    for index, x in enumerate(range(120, 721, 100)):
        draw.line((x, 508, x, 520), fill=0, width=2)
        draw.text((x - 6, 528), str(index * 10), fill=0)
    for index, y in enumerate(range(80, 521, 80)):
        draw.line((120, y, 134, y), fill=0, width=2)
        draw.text((78, y - 6), str(80 - index * 20), fill=0)
    draw.text((300, 560), "Рис. 37.", fill=0)
    return np.array(image)


def test_diagram_crop_keeps_the_frame_and_drops_the_rest_of_the_page() -> None:
    page = np.full((800, 1000), 255, dtype=np.uint8)
    page[80:521, 120:721] = _plate()[80:521, 120:721]
    crop = HandbookDiagramCrop()
    words = [
        {"text": "Рис.", "left": 290, "top": 558, "width": 36, "height": 14},
        {"text": "37.", "left": 332, "top": 558, "width": 18, "height": 14},
    ]
    crop._labels.words = lambda _image: words  # type: ignore[method-assign]
    cut = crop.crop(page, 37)
    assert cut.shape[0] < page.shape[0]
    assert cut.shape[1] < page.shape[1]
    assert cut.shape[0] > 400
    assert cut.shape[1] > 500


def test_frame_finder_picks_the_frame_above_the_caption() -> None:
    mask = ink_mask(_plate())
    boxes = HandbookFrameFinder().boxes(mask)
    assert boxes
    chosen = HandbookFrameFinder().nearest_below(boxes, (340.0, 572.0))
    beside = HandbookFrameFinder().nearest_below(boxes, (70.0, 300.0))
    assert beside == chosen
    assert chosen[0] <= 130
    assert chosen[2] >= 700


def test_frame_finder_merges_overlapping_split_pieces() -> None:
    image = Image.new("L", (800, 1000), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((100, 60, 160, 720), fill=0)
    draw.rectangle((100, 60, 660, 120), fill=0)
    draw.rectangle((600, 220, 660, 920), fill=0)
    draw.rectangle((140, 860, 660, 920), fill=0)
    boxes = HandbookFrameFinder().boxes(ink_mask(np.array(image)))
    assert len(boxes) == 1
    x0, y0, x1, y1 = boxes[0]
    assert x0 <= 110
    assert y0 <= 70
    assert x1 >= 650
    assert y1 >= 910


def test_axis_labels_keep_a_linear_scale_and_drop_a_bad_reading() -> None:
    words = [
        {"text": "0", "left": 114, "top": 528, "width": 12, "height": 12},
        {"text": "10", "left": 212, "top": 528, "width": 16, "height": 12},
        {"text": "20", "left": 312, "top": 528, "width": 16, "height": 12},
        {"text": "30", "left": 412, "top": 528, "width": 16, "height": 12},
        {"text": "99", "left": 512, "top": 528, "width": 16, "height": 12},
        {"text": "80", "left": 78, "top": 74, "width": 16, "height": 12},
        {"text": "60", "left": 78, "top": 154, "width": 16, "height": 12},
        {"text": "40", "left": 78, "top": 234, "width": 16, "height": 12},
    ]
    corners = {
        "topLeft": (120.0, 80.0),
        "topRight": (720.0, 80.0),
        "bottomLeft": (120.0, 520.0),
        "bottomRight": (720.0, 520.0),
    }
    ticks = {"bottom": [120.0, 220.0, 320.0, 420.0, 520.0], "left": [80.0, 160.0, 240.0]}
    x_ticks, y_ticks = HandbookAxisLabels().axis_ticks(words, corners, ticks)
    assert x_ticks == [0.0, 10.0, 20.0, 30.0]
    assert y_ticks == [80.0, 60.0, 40.0]


def test_config_writer_names_the_primary_figure(tmp_path: Path) -> None:
    crop_dir = tmp_path / "crops"
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    crop_dir.mkdir()
    Image.fromarray(_plate()).save(crop_dir / "NaCl-H2O.png")
    candidate = work / "candidates" / "NaCl-H2O.json"
    candidate.parent.mkdir(parents=True)
    candidate.write_text(
        json.dumps(
            {
                "system": "NaCl-H2O",
                "components": ["H2O", "NaCl"],
                    "source": {"ref": "handbook-crop-NaCl-H2O", "figure": "Fig. 37", "pdfPage": 1},
            }
        ),
        encoding="utf-8",
    )

    def words(_image: np.ndarray) -> list[dict]:
        return [
            {"text": "Рис.", "left": 290, "top": 558, "width": 36, "height": 14},
            {"text": "37.", "left": 332, "top": 558, "width": 18, "height": 14},
            {"text": "0", "left": 114, "top": 528, "width": 12, "height": 12},
            {"text": "10", "left": 212, "top": 528, "width": 16, "height": 12},
            {"text": "20", "left": 312, "top": 528, "width": 16, "height": 12},
            {"text": "30", "left": 412, "top": 528, "width": 16, "height": 12},
            {"text": "40", "left": 512, "top": 528, "width": 16, "height": 12},
            {"text": "50", "left": 612, "top": 528, "width": 16, "height": 12},
            {"text": "60", "left": 708, "top": 528, "width": 16, "height": 12},
            {"text": "80", "left": 78, "top": 74, "width": 16, "height": 12},
            {"text": "60", "left": 78, "top": 154, "width": 16, "height": 12},
            {"text": "40", "left": 78, "top": 234, "width": 16, "height": 12},
            {"text": "20", "left": 78, "top": 314, "width": 16, "height": 12},
            {"text": "0", "left": 84, "top": 394, "width": 12, "height": 12},
            {"text": "-20", "left": 72, "top": 474, "width": 22, "height": 12},
        ]

    writer = AqueousConfigWriter(
        crop_dir=crop_dir,
        work_dir=work,
        dataset_dir=dataset,
        read_words=words,
    )
    writer.ensure("NaCl-H2O")
    config = json.loads((dataset / "configs" / "NaCl-H2O.config.json").read_text(encoding="utf-8"))
    assert config["system"] == "NaCl-H2O"
    assert config["axes"]["x"]["component"] == "NaCl"
    x_ticks = config["axes"]["x"]["ticks"]
    assert len(x_ticks) >= 2
    assert x_ticks == sorted(x_ticks)
    assert len(config["axes"]["y"]["ticks"]) >= 2
    assert len(config["axes"]["x"]["tickPixels"]) == len(x_ticks)
    assert len(config["axes"]["y"]["tickPixels"]) == len(config["axes"]["y"]["ticks"])
    assert config["liquidus"] == []
    assert config["frameSearchBox"][0] < 140
    writer.ensure("NaCl-H2O")
    assert (dataset / "configs" / "NaCl-H2O.config.json").is_file()
    path = dataset / "configs" / "NaCl-H2O.config.json"
    path.write_text(
        json.dumps({**config, "liquidus": [{"phase": "stale"}], "axes": {"x": {"ticks": [0]}, "y": {"ticks": [0]}}}),
        encoding="utf-8",
    )
    writer.rewrite("NaCl-H2O")
    rebuilt = json.loads(path.read_text(encoding="utf-8"))
    assert rebuilt["liquidus"] == []
    assert rebuilt["axes"]["x"]["ticks"] == x_ticks
    assert len(rebuilt["axes"]["y"]["ticks"]) >= 2
