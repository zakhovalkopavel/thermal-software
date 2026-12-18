"""Model coefficient folding into models/<property>/<model>.json."""

from __future__ import annotations

import json
from pathlib import Path

from solution_data.model_ingest import ModelIngest


def test_aseyev_methods_split_by_property_with_groups(tmp_path: Path) -> None:
    solution = tmp_path / "solution"
    methods = solution / "aseyev-methods"
    methods.mkdir(parents=True)
    (methods / "density-coefficients.json").write_text(
        json.dumps(
            {
                "format": {"id": "solution-coefficient-table", "version": 1},
                "id": "aseyev-methods-density",
                "content": "coefficients",
                "properties": ["density"],
                "basis": {"ref": "AseyevMethods2001"},
                "tables": [
                    {
                        "id": "1.1",
                        "groups": [
                            {
                                "formula": "AgClO4",
                                "coefficients": {"a0": 7.976, "a1": -0.0067, "a2": 0.0835},
                                "massPercentFrom": 0.0,
                                "massPercentTo": 35.0,
                                "celsiusFrom": 0.0,
                                "celsiusTo": 100.0,
                            },
                            {
                                "formula": "AgClO4",
                                "coefficients": {"a0": 5.3, "a1": -0.0077, "a2": 0.16},
                                "massPercentFrom": 35.0,
                                "massPercentTo": 65.0,
                                "celsiusFrom": 0.0,
                                "celsiusTo": 100.0,
                            },
                        ],
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    models = tmp_path / "models"
    approx = ModelIngest.run(solution, models)
    out = models / "density" / "aseyev-methods.json"
    assert out.is_file()
    blocks = approx["AgClO4"]["density"]
    assert blocks[0]["model"] == "aseyev-methods"
    assert blocks[0]["path"] == "models/density/aseyev-methods.json"
    assert len(blocks[0]["groups"]) == 2
    assert blocks[0]["groups"][0]["massPercentFrom"] == 0.0
    assert "formula" not in blocks[0]["groups"][0]


def test_laliberte_cooper_merges_solutes(tmp_path: Path) -> None:
    solution = tmp_path / "solution"
    density = solution / "density"
    density.mkdir(parents=True)
    for formula, c0 in (("NaCl", 1.0), ("KCl", 2.0)):
        (density / f"{formula}.json").write_text(
            json.dumps(
                {
                    "format": {"id": "solution-density-dataset", "version": 1},
                    "id": formula,
                    "solute": formula,
                    "property": "density",
                    "coefficients": {"c0": c0},
                    "basis": {"ref": "LaliberteCooper2004"},
                }
            ),
            encoding="utf-8",
        )
    models = tmp_path / "models"
    approx = ModelIngest.run(solution, models)
    doc = json.loads(
        (models / "density" / "laliberte-cooper-2004.json").read_text(encoding="utf-8")
    )
    assert set(doc["solutes"]) == {"NaCl", "KCl"}
    assert approx["KCl"]["density"][0]["groups"][0]["coefficients"]["c0"] == 2.0
