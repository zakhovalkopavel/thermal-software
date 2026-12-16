"""Figure-index boiling and plate-role flags."""

from __future__ import annotations

import json
from pathlib import Path

from aqueous_phase_diagrams.handbook_figure_index import HandbookFigureIndex
from aqueous_phase_diagrams.handbook_plate_draft import HandbookPlateDraft


def test_plate_draft_ids() -> None:
    assert HandbookPlateDraft.primary_id("KNO3-H2O-f391") == "KNO3-H2O"
    assert HandbookPlateDraft.draft_id("KNO3-H2O", 390, primary=True) == "KNO3-H2O"
    assert HandbookPlateDraft.draft_id("KNO3-H2O", 391, primary=False) == "KNO3-H2O-f391"
    assert HandbookPlateDraft.figure_number("KNO3-H2O-f391") == 391
    assert HandbookPlateDraft.is_sibling("KNO3-H2O-f391")
    assert not HandbookPlateDraft.is_sibling("KNO3-H2O")
    assert "Closed" in HandbookPlateDraft.plate_label(figure=391, plate_role="closedVolume")


def test_has_boiling_false_for_solubility_plate(tmp_path: Path) -> None:
    path = tmp_path / "figure-index.json"
    path.write_text(
        json.dumps(
            {
                "figures": [
                    {
                        "figure": 478,
                        "formula": "(NH4)2CO3",
                        "boilingMentioned": False,
                        "closedVolume": False,
                        "kind": "solubility",
                    }
                ],
                "systems": [
                    {
                        "formula": "(NH4)2CO3",
                        "boiling": False,
                        "figures": [478],
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    index = HandbookFigureIndex(path)
    assert index.has_boiling(478, "(NH4)2CO3") is False
    assert index.closed_volume(478) is False
    assert index.plate_role(478, primary=True) == "atmospheric"
    assert index.kind(478) == "solubility"


def test_has_boiling_true_when_mentioned(tmp_path: Path) -> None:
    path = tmp_path / "figure-index.json"
    path.write_text(
        json.dumps(
            {
                "figures": [
                    {
                        "figure": 37,
                        "formula": "NaCl",
                        "boilingMentioned": True,
                        "closedVolume": False,
                        "kind": "solubility",
                    }
                ],
                "systems": [{"formula": "NaCl", "boiling": True, "figures": [37]}],
            }
        ),
        encoding="utf-8",
    )
    assert HandbookFigureIndex(path).has_boiling(37, "NaCl") is True
