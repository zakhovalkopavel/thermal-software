"""Handbook plate crops become Water–salt review drafts."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

import numpy as np
from PIL import Image, ImageDraw

from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_crop_writer import HandbookCropWriter
from aqueous_phase_diagrams.handbook_plate_locator import HandbookPlateLocator
from aqueous_phase_diagrams.utils.handbook_system_id import handbook_system_id
from aqueous_phase_diagrams.utils.handbook_system_name import handbook_system_name
from phase_diagrams.review.draft_system_lister import DraftSystemLister


def test_system_id_matches_existing_mgcl2_slug() -> None:
    assert handbook_system_id("MgCl2") == "MgCl2-H2O"
    assert handbook_system_id("Ca(NO3)2") == "Ca(NO3)2-H2O"
    assert handbook_system_id("LiCl") == "LiCl-H2O"
    assert handbook_system_name("NaCl") == "NaCl-H2O"
    assert handbook_system_name("Ca(NO3)2") == "Ca(NO3)2-H2O"


def test_plate_page_follows_the_short_figure_label(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0020.txt").write_text("Рис. 35 построен по данным.\n", encoding="utf-8")
    (ocr / "page-0021.txt").write_text("Рис. 35.\nРис. 36.\n", encoding="utf-8")
    (ocr / "page-0025.txt").write_text("Рис. 47.\nОсобые точки.\n", encoding="utf-8")
    (ocr / "page-0022.txt").write_text("Рис. 40.\n", encoding="utf-8")
    (ocr / "page-0023.txt").write_text("Рис. 40 построен в замкнутом объеме.\n", encoding="utf-8")
    locator = HandbookPlateLocator(ocr)
    assert locator.plate_page(35, 20) == 21
    assert locator.plate_page(47, 25) == 25
    assert locator.plate_page(40, 23) == 22


def test_crop_lists_a_new_system_and_keeps_a_reviewed_draft(tmp_path: Path) -> None:
    index = tmp_path / "figure-index.json"
    index.write_text(
        json.dumps(
            {
                "figures": [
                    {
                        "figure": 35,
                        "printedPage": 20,
                        "closedVolume": False,
                    },
                    {
                        "figure": 47,
                        "printedPage": 25,
                        "closedVolume": False,
                    },
                ],
                "systems": [
                    {
                        "formula": "LiCl",
                        "system": "H2O-LiCl",
                        "figures": [35],
                    },
                    {
                        "formula": "MgCl2",
                        "system": "H2O-MgCl2",
                        "figures": [47],
                    },
                ],
            }
        ),
        encoding="utf-8",
    )
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0021.txt").write_text("Рис. 35.\n", encoding="utf-8")
    (ocr / "page-0025.txt").write_text("Рис. 47.\n", encoding="utf-8")
    dataset = tmp_path / "dataset"
    dataset.mkdir()
    (dataset / "sources.json").write_text(
        json.dumps({"sources": {"russian-solubility-handbook": {"file": "book.djvu"}}}),
        encoding="utf-8",
    )
    work = tmp_path / "work"
    reviewed = work / "candidates" / "MgCl2-H2O.json"
    reviewed.parent.mkdir(parents=True)
    reviewed.write_text(
        json.dumps({"system": "H2O-MgCl2", "liquidus": [{"points": [[0, 0]]}]}),
        encoding="utf-8",
    )
    overlay = work / "overlays" / "MgCl2-H2O.png"
    overlay.parent.mkdir(parents=True)
    overlay.write_bytes(b"keep")

    def render(_djvu: Path, page: int, _dpi: int, _cache: Path) -> np.ndarray:
        assert page in set(range(18, 29))
        return np.full((4, 6), 200, dtype=np.uint8)

    crops = tmp_path / "crops"
    result = HandbookCropWriter(
        index_path=index,
        ocr_dir=ocr,
        djvu=tmp_path / "book.djvu",
        crop_dir=crops,
        work_dir=work,
        dataset_dir=dataset,
        render=render,
    ).run()
    assert result["systems"] == 2
    assert (crops / "LiCl-H2O.png").is_file()
    assert (work / "overlays" / "LiCl-H2O.png").is_file()
    draft = json.loads((work / "candidates" / "LiCl-H2O.json").read_text(encoding="utf-8"))
    assert draft["system"] == "LiCl-H2O"
    assert draft["components"] == ["H2O", "LiCl"]
    assert draft["source"]["pdfPage"] == 1
    sources = json.loads((dataset / "sources.json").read_text(encoding="utf-8"))
    assert sources["sources"]["handbook-crop-LiCl-H2O"]["file"].endswith("LiCl-H2O.png")
    rows = DraftSystemLister(work_root=work, dataset_root=dataset).list_systems()
    by_id = {row["id"]: row for row in rows}
    assert by_id["LiCl-H2O"]["hasImage"] is True
    assert reviewed.read_text(encoding="utf-8").startswith("{")
    assert overlay.read_bytes() == b"keep"


def test_caption_points_keep_a_one_digit_ocr_miss_beside_the_prefix() -> None:
    words = [
        {"text": "Рис.", "left": 451.0, "top": 1469.0, "width": 96.0, "height": 40.0},
        {"text": "447.", "left": 570.0, "top": 1469.0, "width": 88.0, "height": 40.0},
    ]
    points = HandbookAxisLabels().caption_points(words, 147)
    assert points == []
    assert HandbookAxisLabels().caption_points(words, 447)


def test_caption_points_do_not_borrow_another_printed_figure() -> None:
    words = [
        {"text": "Рис.", "left": 1559.0, "top": 2690.0, "width": 96.0, "height": 40.0},
        {"text": "369.", "left": 1683.0, "top": 2690.0, "width": 88.0, "height": 40.0},
    ]
    assert HandbookAxisLabels().caption_points(words, 368) == []


def test_existing_crop_is_replaced_when_caption_is_another_figure(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    index = tmp_path / "figure-index.json"
    index.write_text(
        json.dumps(
            {
                "figures": [{"figure": 404, "printedPage": 152, "closedVolume": False}],
                "systems": [{"formula": "Ba(NO3)2", "system": "H2O-Ba(NO3)2", "figures": [404]}],
            }
        ),
        encoding="utf-8",
    )
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0155.txt").write_text("Рис. 404.\n", encoding="utf-8")
    dataset = tmp_path / "dataset"
    dataset.mkdir()
    (dataset / "sources.json").write_text(json.dumps({"sources": {}}), encoding="utf-8")
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    crops.mkdir()
    stale = crops / "Ba(NO3)2-H2O.png"
    Image.fromarray(np.full((6, 8), 20, dtype=np.uint8)).save(stale)
    overlay = work / "overlays" / "Ba(NO3)2-H2O.png"
    overlay.parent.mkdir(parents=True)
    Image.fromarray(np.full((6, 8), 20, dtype=np.uint8)).save(overlay)
    before = stale.read_bytes()

    def render(_djvu: Path, page: int, _dpi: int, _cache: Path) -> np.ndarray:
        assert page == 155
        return np.full((8, 10), 190, dtype=np.uint8)

    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.is_page",
        lambda self, image: False,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.names_other_figure",
        lambda self, image, figure: True,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.crop",
        lambda self, image, figure, **_kwargs: image,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.mentions",
        lambda self, image, formula: True,
    )
    HandbookCropWriter(
        index_path=index,
        ocr_dir=ocr,
        djvu=tmp_path / "book.djvu",
        crop_dir=crops,
        work_dir=work,
        dataset_dir=dataset,
        render=render,
    ).run()
    assert stale.read_bytes() != before
    assert overlay.read_bytes() != before


def test_caption_points_keep_a_bare_figure_number() -> None:
    words = [{"text": "31", "left": 714.0, "top": 2517.0, "width": 43.0, "height": 37.0}]
    points = HandbookAxisLabels().caption_points(words, 31)
    assert points == [(735.5, 2535.5)]


def test_publish_refreshes_overlay_when_crop_size_changes(tmp_path: Path) -> None:
    index = tmp_path / "figure-index.json"
    index.write_text(
        json.dumps(
            {
                "figures": [{"figure": 390, "printedPage": 148, "closedVolume": False}],
                "systems": [{"formula": "KNO3", "system": "H2O-KNO3", "figures": [390]}],
            }
        ),
        encoding="utf-8",
    )
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0149.txt").write_text("Рис. 390.\n", encoding="utf-8")
    dataset = tmp_path / "dataset"
    dataset.mkdir()
    (dataset / "sources.json").write_text(json.dumps({"sources": {}}), encoding="utf-8")
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    crops.mkdir()
    crop = crops / "KNO3-H2O.png"
    Image.fromarray(np.full((40, 30), 40, dtype=np.uint8)).save(crop)
    overlay = work / "overlays" / "KNO3-H2O.png"
    overlay.parent.mkdir(parents=True)
    Image.fromarray(np.full((20, 15), 10, dtype=np.uint8)).save(overlay)

    writer = HandbookCropWriter(
        index_path=index,
        ocr_dir=ocr,
        djvu=tmp_path / "book.djvu",
        crop_dir=crops,
        work_dir=work,
        dataset_dir=dataset,
        render=lambda *_args, **_kwargs: np.full((40, 30), 40, dtype=np.uint8),
    )
    writer._publish(
        "KNO3-H2O",
        "KNO3-H2O",
        {"formula": "KNO3", "system": "H2O-KNO3", "figures": [390]},
        {
            "figure": 390,
            "captionPage": 148,
            "platePage": 149,
            "closedVolume": False,
            "draftId": "KNO3-H2O",
            "plateRole": "atmospheric",
        },
        crop,
        force=False,
    )
    with Image.open(overlay) as shown:
        assert shown.size == (30, 40)
    cache = work / "renders" / "handbook-crop-KNO3-H2O-p1-400dpi.png"
    assert cache.is_file()
    with Image.open(cache) as cached:
        assert cached.size == (30, 40)


def test_stale_crop_when_bottom_frame_line_is_missing() -> None:
    from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop

    image = Image.new("L", (600, 700), 255)
    draw = ImageDraw.Draw(image)
    draw.rectangle((80, 40, 520, 520), outline=0, width=4)
    cropped = np.array(image)[:400, :]
    crop = HandbookDiagramCrop()
    assert crop.missing_frame_bottom(cropped) is True
    assert crop.stale(cropped, 376, "KNO2", ["KNO2", "NaNO2"]) is True


def test_crop_keeps_caption_frame_when_a_sibling_salt_plate_scores_higher(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop

    page = np.full((800, 1000), 255, dtype=np.uint8)
    page[80:400, 100:400] = 20
    page[80:400, 550:900] = 40
    crop = HandbookDiagramCrop()
    monkeypatch.setattr(
        crop,
        "_box",
        lambda image, figure, exact=False: (100, 80, 400, 400),
    )
    monkeypatch.setattr(crop, "mentions", lambda image, formula: False)
    monkeypatch.setattr(
        crop,
        "_named_crop",
        lambda image, formula: image[80:400, 550:900],
    )
    cut = crop.crop(page, 390, formula="KNO3")
    assert cut.shape == (320, 300)
    assert int(cut[0, 0]) == 20


def test_crop_replaces_a_misread_caption_with_the_named_salt_frame(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """CaCl₂ Fig. 51 band OCR as \"54\" must not become the BaCl₂ crop."""
    from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop

    page = np.full((800, 1000), 255, dtype=np.uint8)
    page[80:400, 100:400] = 20
    page[450:750, 550:900] = 40
    crop = HandbookDiagramCrop()
    monkeypatch.setattr(
        crop,
        "_box",
        lambda image, figure, exact=False: (100, 80, 400, 400),
    )
    monkeypatch.setattr(crop, "names_other_figure", lambda image, figure: True)
    monkeypatch.setattr(crop, "mentions", lambda image, formula: formula == "BaCl2" and int(image[0, 0]) == 40)
    monkeypatch.setattr(
        crop,
        "_named_crop",
        lambda image, formula: image[450:750, 550:900],
    )
    cut = crop.crop(page, 54, formula="BaCl2")
    assert cut.shape == (300, 350)
    assert int(cut[0, 0]) == 40


def test_crop_writes_closed_volume_sibling_draft(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    index = tmp_path / "figure-index.json"
    index.write_text(
        json.dumps(
            {
                "figures": [
                    {
                        "figure": 390,
                        "printedPage": 148,
                        "closedVolume": False,
                        "boilingMentioned": True,
                        "kind": "solubility",
                        "formula": "KNO3",
                    },
                    {
                        "figure": 391,
                        "printedPage": 148,
                        "closedVolume": True,
                        "boilingMentioned": True,
                        "kind": "solubility",
                        "formula": "KNO3",
                    },
                ],
                "systems": [
                    {
                        "formula": "KNO3",
                        "system": "H2O-KNO3",
                        "figures": [390, 391],
                        "boiling": True,
                        "closedVolume": True,
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0149.txt").write_text("Рис. 390.\nРис. 391.\n", encoding="utf-8")
    dataset = tmp_path / "dataset"
    dataset.mkdir()
    (dataset / "sources.json").write_text(json.dumps({"sources": {}}), encoding="utf-8")
    work = tmp_path / "work"
    crops = tmp_path / "crops"

    def render(_djvu: Path, page: int, _dpi: int, _cache: Path) -> np.ndarray:
        return np.full((12, 16), 180, dtype=np.uint8)

    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.is_page",
        lambda self, image: False,
    )

    def crop(_self: object, image: np.ndarray, figure: int, **_kwargs: object) -> np.ndarray:
        # Distinct rasters so the closed plate is not dropped as a duplicate.
        if int(figure) == 391:
            return np.full_like(image, 90)
        return image

    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.crop",
        crop,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.mentions",
        lambda self, image, formula: True,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.stale",
        lambda self, image, figure, formula, formulas: True,
    )
    result = HandbookCropWriter(
        index_path=index,
        ocr_dir=ocr,
        djvu=tmp_path / "book.djvu",
        crop_dir=crops,
        work_dir=work,
        dataset_dir=dataset,
        render=render,
    ).run()
    assert result["systems"] == 1
    row = result["rows"][0]
    assert row["primaryDraftId"] == "KNO3-H2O"
    assert [plate["draftId"] for plate in row["plates"]] == ["KNO3-H2O", "KNO3-H2O-f391"]
    assert (crops / "KNO3-H2O.png").is_file()
    assert (crops / "KNO3-H2O-f391.png").is_file()
    sibling = json.loads((work / "candidates" / "KNO3-H2O-f391.json").read_text(encoding="utf-8"))
    assert sibling["source"]["figure"] == "Fig. 391"
    assert sibling["source"]["closedVolume"] is True
    assert sibling["source"]["hasBoiling"] is True
    sources = json.loads((dataset / "sources.json").read_text(encoding="utf-8"))
    assert "handbook-crop-KNO3-H2O-f391" in sources["sources"]
    manifest = json.loads((work / "crops.json").read_text(encoding="utf-8"))
    assert len(manifest["systems"][0]["plates"]) == 2


def test_crop_drops_closed_sibling_that_matches_primary(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """KNO₃ Fig. 391 fell back onto Fig. 390 pixels — keep only the atmospheric plate."""
    index = tmp_path / "figure-index.json"
    index.write_text(
        json.dumps(
            {
                "figures": [
                    {
                        "figure": 390,
                        "printedPage": 148,
                        "closedVolume": False,
                        "boilingMentioned": True,
                        "kind": "solubility",
                        "formula": "KNO3",
                    },
                    {
                        "figure": 391,
                        "printedPage": 148,
                        "closedVolume": True,
                        "boilingMentioned": False,
                        "kind": "closed-volume",
                        "formula": "KNO3",
                    },
                ],
                "systems": [
                    {
                        "formula": "KNO3",
                        "system": "H2O-KNO3",
                        "figures": [390, 391],
                        "boiling": True,
                        "closedVolume": True,
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0149.txt").write_text("Рис. 390.\n", encoding="utf-8")
    dataset = tmp_path / "dataset"
    dataset.mkdir()
    (dataset / "sources.json").write_text(
        json.dumps({"sources": {"handbook-crop-KNO3-H2O-f391": {"file": "old.png"}}}),
        encoding="utf-8",
    )
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    (work / "candidates").mkdir(parents=True)
    (work / "candidates" / "KNO3-H2O-f391.json").write_text("{}", encoding="utf-8")

    def render(_djvu: Path, page: int, _dpi: int, _cache: Path) -> np.ndarray:
        return np.full((12, 16), 180, dtype=np.uint8)

    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.is_page",
        lambda self, image: False,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.crop",
        lambda self, image, figure, **_kwargs: image,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.mentions",
        lambda self, image, formula: True,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_diagram_crop.HandbookDiagramCrop.stale",
        lambda self, image, figure, formula, formulas: True,
    )
    result = HandbookCropWriter(
        index_path=index,
        ocr_dir=ocr,
        djvu=tmp_path / "book.djvu",
        crop_dir=crops,
        work_dir=work,
        dataset_dir=dataset,
        render=render,
    ).run()
    row = result["rows"][0]
    assert [plate["draftId"] for plate in row["plates"]] == ["KNO3-H2O"]
    assert not (crops / "KNO3-H2O-f391.png").is_file()
    assert not (work / "candidates" / "KNO3-H2O-f391.json").is_file()
    sources = json.loads((dataset / "sources.json").read_text(encoding="utf-8"))
    assert "handbook-crop-KNO3-H2O-f391" not in sources["sources"]
    assert "handbook-crop-KNO3-H2O" in sources["sources"]
