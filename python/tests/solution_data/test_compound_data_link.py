"""compound-data solutionData linker rules."""

from __future__ import annotations

import json
from pathlib import Path

from solution_data.compound_data_link import CompoundDataLink


def _write_compound_file(root: Path, formula: str = "NaCl") -> Path:
    path = root / "inorganic" / "Na" / f"{formula}-sodium-chloride.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "class": "inorganic",
                "group": "Na",
                "displayFormula": formula,
                "entries": {
                    "7647-14-5": {
                        "compoundId": "sodium_chloride",
                        "formula": formula,
                        "name": "sodium chloride",
                    }
                },
            }
        ),
        encoding="utf-8",
    )
    return path


def test_sets_missing_link(tmp_path: Path) -> None:
    compound_data = tmp_path / "compound-data"
    path = _write_compound_file(compound_data)
    compounds = tmp_path / "compounds"
    compounds.mkdir()
    (compounds / "NaCl.json").write_text("{}\n", encoding="utf-8")
    report = CompoundDataLink.run(compound_data, compounds, {"NaCl"})
    doc = json.loads(path.read_text(encoding="utf-8"))
    assert doc["entries"]["7647-14-5"]["solutionData"] == "NaCl"
    assert len(report["linked"]) == 1


def test_skips_valid_existing_link(tmp_path: Path) -> None:
    compound_data = tmp_path / "compound-data"
    path = _write_compound_file(compound_data)
    doc = json.loads(path.read_text(encoding="utf-8"))
    doc["entries"]["7647-14-5"]["solutionData"] = "NaCl"
    path.write_text(json.dumps(doc), encoding="utf-8")
    compounds = tmp_path / "compounds"
    compounds.mkdir()
    (compounds / "NaCl.json").write_text("{}\n", encoding="utf-8")
    report = CompoundDataLink.run(compound_data, compounds, {"NaCl"})
    assert report["linked"] == []
    assert len(report["skippedValid"]) == 1
    assert report["filesTouched"] == 0


def test_replaces_broken_link(tmp_path: Path) -> None:
    compound_data = tmp_path / "compound-data"
    path = _write_compound_file(compound_data)
    doc = json.loads(path.read_text(encoding="utf-8"))
    doc["entries"]["7647-14-5"]["solutionData"] = "MissingSalt"
    path.write_text(json.dumps(doc), encoding="utf-8")
    compounds = tmp_path / "compounds"
    compounds.mkdir()
    (compounds / "NaCl.json").write_text("{}\n", encoding="utf-8")
    report = CompoundDataLink.run(compound_data, compounds, {"NaCl"})
    updated = json.loads(path.read_text(encoding="utf-8"))
    assert updated["entries"]["7647-14-5"]["solutionData"] == "NaCl"
    assert len(report["replacedInvalid"]) == 1
    assert len(report["linked"]) == 1


def test_links_from_file_display_formula_when_entry_formula_missing(
    tmp_path: Path,
) -> None:
    compound_data = tmp_path / "compound-data"
    path = compound_data / "inorganic" / "Ca" / "CaCl2-calcium-chloride.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "class": "inorganic",
                "group": "Ca",
                "displayFormula": "CaCl2",
                "entries": {
                    "10043-52-4": {
                        "compoundId": "calcium_chloride",
                        "name": "calcium chloride",
                    }
                },
            }
        ),
        encoding="utf-8",
    )
    compounds = tmp_path / "compounds"
    compounds.mkdir()
    (compounds / "CaCl2.json").write_text("{}\n", encoding="utf-8")
    report = CompoundDataLink.run(compound_data, compounds, {"CaCl2"})
    doc = json.loads(path.read_text(encoding="utf-8"))
    assert doc["entries"]["10043-52-4"]["solutionData"] == "CaCl2"
    assert len(report["linked"]) == 1


def test_clears_broken_link_without_compound_file(tmp_path: Path) -> None:
    compound_data = tmp_path / "compound-data"
    path = _write_compound_file(compound_data, formula="AgClO4")
    doc = json.loads(path.read_text(encoding="utf-8"))
    entry = next(iter(doc["entries"].values()))
    entry["formula"] = "AgClO4"
    entry["solutionData"] = "AgClO4"
    path.write_text(json.dumps(doc), encoding="utf-8")
    compounds = tmp_path / "compounds"
    compounds.mkdir()
    report = CompoundDataLink.run(compound_data, compounds, set())
    updated = json.loads(path.read_text(encoding="utf-8"))
    assert "solutionData" not in next(iter(updated["entries"].values()))
    assert report["replacedInvalid"][0]["previous"] == "AgClO4"
