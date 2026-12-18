"""Merge Laliberté water auxiliaries into compound-data H2O."""

from __future__ import annotations

import json
from pathlib import Path

from solution_data.compound_data_water_merge import CompoundDataWaterMerge


def test_merges_water_into_compound_data(tmp_path: Path) -> None:
    solution = tmp_path / "solution" / "laliberte2009"
    solution.mkdir(parents=True)
    (solution / "water.json").write_text(
        json.dumps(
            {
                "format": {"id": "laliberte-water-properties", "version": 1},
                "id": "water",
                "basis": {"ref": "Laliberte2009"},
                "notes": ["pure water"],
                "density": {"coefficients": {"b0": 999.8}, "unit": "kg/m3"},
                "viscosity": {"coefficients": {"n0": 246.0}, "unit": "mPa.s"},
                "heatCapacity": {"rows": [{"temperatureC": 25.0, "heatCapacityKjKgK": 4.18}]},
            }
        ),
        encoding="utf-8",
    )
    compound_data = tmp_path / "compound-data"
    path = compound_data / "inorganic" / "O" / "H2O-water.json"
    path.parent.mkdir(parents=True)
    path.write_text(
        json.dumps(
            {
                "class": "inorganic",
                "group": "O",
                "displayFormula": "H2O",
                "entries": {
                    "7732-18-5": {
                        "compoundId": "water",
                        "formula": "H2O",
                        "name": "water",
                    }
                },
            }
        ),
        encoding="utf-8",
    )
    report = CompoundDataWaterMerge.run(compound_data, tmp_path / "solution")
    assert report["status"] == "merged"
    doc = json.loads(path.read_text(encoding="utf-8"))
    block = doc["entries"]["7732-18-5"]["laliberte2009"]
    assert block["basis"]["ref"] == "Laliberte2009"
    assert block["density"]["coefficients"]["b0"] == 999.8
    assert "format" not in block
    assert CompoundDataWaterMerge.run(compound_data, tmp_path / "solution")["status"] == (
        "unchanged"
    )


def test_missing_source(tmp_path: Path) -> None:
    report = CompoundDataWaterMerge.run(tmp_path / "cd", tmp_path / "solution")
    assert report["status"] == "missingSource"
