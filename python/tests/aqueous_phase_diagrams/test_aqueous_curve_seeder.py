"""Automatic water-salt seeds follow the printed freezing and boiling strokes."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

from aqueous_phase_diagrams.aqueous_curve_seeder import AqueousCurveSeeder
from aqueous_phase_diagrams.aqueous_stroke_walk import AqueousStrokeWalk
from aqueous_phase_diagrams.constants.aqueous_curves import MIN_STROKE_PX
from aqueous_phase_diagrams.pending_extract import PendingExtract


def _plate() -> Image.Image:
    image = Image.new("L", (520, 560), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((70, 40, 470, 460), outline=0, width=3)
    for x in (150, 250, 350):
        draw.line((x, 448, x, 460), fill=0, width=2)
    for y in (120, 220, 320, 400):
        draw.line((70, y, 82, y), fill=0, width=2)
    draw.line((78, 200, 360, 120), fill=0, width=3)
    draw.line((78, 330, 230, 410), fill=0, width=3)
    draw.line((230, 410, 300, 340), fill=0, width=3)
    draw.line((300, 340, 330, 150), fill=0, width=3)
    return image


def _config() -> dict:
    return {
        "system": "NaCl-H2O",
        "components": ["H2O", "NaCl"],
        "output": "systems/NaCl-H2O.json",
        "idPrefix": "nacl",
        "source": {"figure": "Fig. 37", "caption": "Fig. 37 drawn on handbook p. 21"},
        "frameSearchBox": [40, 20, 500, 490],
        "axisPointers": True,
        "curveFit": True,
        "axes": {
            "x": {"component": "NaCl", "ticks": [10.0, 20.0, 30.0], "tickPixels": [150.0, 250.0, 350.0]},
            "y": {"ticks": [40.0, 20.0, 0.0, -20.0], "tickPixels": [120.0, 220.0, 320.0, 400.0]},
        },
        "phases": ["ice"],
        "endMembers": {},
        "invariants": [],
        "liquidus": [],
    }


def test_stroke_span_keeps_a_flat_ice_curve() -> None:
    path = [(100.0 + index, 400.0 + (index % 3) * 0.2) for index in range(MIN_STROKE_PX + 10)]
    assert AqueousStrokeWalk()._stroke_span(path) >= MIN_STROKE_PX


def test_empty_config_gets_freezing_and_boiling_seeds(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    _plate().save(crops / "NaCl-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "NaCl-H2O.config.json").write_text(json.dumps(_config()), encoding="utf-8")
    words = [
        {"text": "NaCl·2H2O", "left": 240.0, "top": 360.0, "width": 70.0, "height": 16.0},
        {"text": "NaCl", "left": 340.0, "top": 230.0, "width": 36.0, "height": 16.0},
    ]
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: words,
    ).build("NaCl-H2O")
    phases = [branch["phase"] for branch in seeded["liquidus"]]
    assert "ice" in phases
    assert "boiling" in phases
    assert seeded["endMembers"]["ice"]["x"] == 0.0
    assert seeded["endMembers"]["ice"]["labelTemperature"] == 0.0
    assert seeded["endMembers"]["boiling"]["x"] == 0.0
    ice = next(branch for branch in seeded["liquidus"] if branch["phase"] == "ice")
    seed = ice["segments"][0]["seedPixel"]
    assert 78 <= seed[0] <= 250
    assert 320 <= seed[1] <= 420
    boiling = next(branch for branch in seeded["liquidus"] if branch["phase"] == "boiling")
    boil_seed = boiling["segments"][0]["seedPixel"]
    assert 120 <= boil_seed[1] <= 200


def _spur_plate() -> Image.Image:
    image = Image.new("L", (520, 560), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((70, 40, 470, 460), outline=0, width=3)
    for x in (150, 250, 350):
        draw.line((x, 448, x, 460), fill=0, width=2)
    for y in (120, 220, 320, 400):
        draw.line((70, y, 82, y), fill=0, width=2)
    draw.line((78, 200, 360, 118), fill=0, width=3)
    draw.line((78, 330, 230, 410), fill=0, width=3)
    draw.line((230, 410, 300, 340), fill=0, width=3)
    draw.line((300, 340, 360, 118), fill=0, width=3)
    draw.line((330, 230, 250, 236), fill=0, width=3)
    return image


def test_salt_seed_leaves_a_label_spur_and_meets_boiling(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    _spur_plate().save(crops / "NaCl-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "NaCl-H2O.config.json").write_text(json.dumps(_config()), encoding="utf-8")
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).build("NaCl-H2O")
    last = seeded["invariants"][-1]["seedPixel"]
    assert last[0] >= 330
    assert last[1] <= 150
    spur = [
        point
        for invariant in seeded["invariants"]
        for point in [invariant["seedPixel"]]
        if point[0] <= 270 and 210 <= point[1] <= 250
    ]
    assert spur == []
    boiling = next(branch for branch in seeded["liquidus"] if branch["phase"] == "boiling")
    assert boiling["to"] == seeded["invariants"][-1]["id"]


def _pointer_plate() -> Image.Image:
    image = _spur_plate()
    draw = ImageDraw.Draw(image)
    draw.line((324, 250, 430, 250), fill=0, width=3)
    return image


def test_pointer_contact_is_not_a_seed_junction(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    _pointer_plate().save(crops / "NaCl-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "NaCl-H2O.config.json").write_text(json.dumps(_config()), encoding="utf-8")
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).build("NaCl-H2O")
    last = seeded["invariants"][-1]["seedPixel"]
    assert last[0] >= 330
    assert last[1] <= 150
    pointer = [
        invariant["seedPixel"]
        for invariant in seeded["invariants"]
        if invariant["seedPixel"][0] >= 380 and 230 <= invariant["seedPixel"][1] <= 270
    ]
    assert pointer == []
    pixels = [invariant["seedPixel"] for invariant in seeded["invariants"]]
    close = [
        (left, right)
        for left, right in zip(pixels, pixels[1:])
        if ((left[0] - right[0]) ** 2 + (left[1] - right[1]) ** 2) ** 0.5 < 24
    ]
    assert close == []


def test_offset_axis_keeps_the_digitized_water_end(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    _plate().save(crops / "NaCl-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    data = _config()
    data["axes"]["x"]["ticks"] = [40.0, 50.0, 60.0]
    (dataset / "configs" / "NaCl-H2O.config.json").write_text(json.dumps(data), encoding="utf-8")
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).build("NaCl-H2O")
    assert seeded["endMembers"]["ice"]["x"] != 0.0
    assert seeded["endMembers"]["ice"]["labelTemperature"] != 0.0


def test_existing_liquidus_seeds_stay(tmp_path: Path) -> None:
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    data = _config()
    data["liquidus"] = [{"phase": "ice", "from": "end:ice", "to": "kept", "segments": []}]
    path = dataset / "configs" / "MgCl2-H2O.config.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    AqueousCurveSeeder(
        crop_dir=tmp_path / "crops",
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).ensure("MgCl2-H2O")
    kept = json.loads(path.read_text(encoding="utf-8"))
    assert kept["liquidus"][0]["to"] == "kept"


def _guide_only_plate() -> Image.Image:
    """Ice + salt stroke plus a flat mid-T horizontal guide (false boiling)."""
    image = Image.new("L", (520, 560), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((70, 40, 470, 460), outline=0, width=3)
    for x in (150, 250, 350):
        draw.line((x, 448, x, 460), fill=0, width=2)
    for y in (120, 220, 320, 400):
        draw.line((70, y, 82, y), fill=0, width=2)
    draw.line((78, 330, 230, 410), fill=0, width=3)
    draw.line((230, 410, 360, 200), fill=0, width=3)
    draw.line((78, 220, 400, 220), fill=0, width=3)
    return image


def test_index_flag_blocks_false_boiling_seed(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    _guide_only_plate().save(crops / "Salt-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    data = _config()
    data["system"] = "Salt-H2O"
    data["components"] = ["H2O", "Salt"]
    data["source"] = {
        "figure": "Fig. 478",
        "caption": "Fig. 478 drawn on handbook p. 191",
        "hasBoiling": False,
    }
    (dataset / "configs" / "Salt-H2O.config.json").write_text(json.dumps(data), encoding="utf-8")
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).build("Salt-H2O")
    phases = [branch["phase"] for branch in seeded["liquidus"]]
    assert "boiling" not in phases
    assert "boiling" not in seeded["endMembers"]
    assert seeded["source"]["hasBoiling"] is False


def test_flat_axis_guide_is_not_seeded_as_boiling(tmp_path: Path) -> None:
    crops = tmp_path / "crops"
    crops.mkdir()
    image = Image.new("L", (520, 560), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((70, 40, 470, 460), outline=0, width=3)
    for y in (120, 220, 320, 400):
        draw.line((70, y, 82, y), fill=0, width=2)
    draw.line((78, 330, 230, 410), fill=0, width=3)
    draw.line((230, 410, 360, 200), fill=0, width=3)
    draw.line((78, 200, 420, 200), fill=0, width=3)
    image.save(crops / "NaCl-H2O.png")
    dataset = tmp_path / "dataset"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "NaCl-H2O.config.json").write_text(json.dumps(_config()), encoding="utf-8")
    seeded = AqueousCurveSeeder(
        crop_dir=crops,
        work_dir=tmp_path / "work",
        dataset_dir=dataset,
        read_words=lambda _image: [],
    ).build("NaCl-H2O")
    assert "boiling" not in [branch["phase"] for branch in seeded["liquidus"]]


def test_axes_without_liquidus_points_stay_pending(tmp_path: Path) -> None:
    work = tmp_path / "work"
    (work / "candidates").mkdir(parents=True)
    (work / "candidates" / "NaCl-H2O.json").write_text(
        json.dumps(
            {
                "liquidus": [],
                "invariantPoints": [],
                "digitization": {"axes": {"x": {"values": [10.0]}}},
            }
        ),
        encoding="utf-8",
    )
    pending = PendingExtract(
        work_dir=work,
        dataset_dir=tmp_path / "dataset",
        extract=lambda _system: 0,
    ).pending()
    assert pending == ["NaCl-H2O"]
