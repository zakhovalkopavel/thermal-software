"""Compound experimental merge grouped by property and concentration."""

from __future__ import annotations

import json
from pathlib import Path

from solution_data.compound_ingest import CompoundIngest


def test_writes_experimental_compounds_with_model_links_only(tmp_path: Path) -> None:
    solution = tmp_path / "solution"
    props = solution / "aseyev-properties"
    props.mkdir(parents=True)
    (props / "NaCl.json").write_text(
        json.dumps(
            {
                "format": {"id": "solution-measurement-compound", "version": 1},
                "id": "NaCl",
                "solute": "NaCl",
                "content": "measurements",
                "properties": ["surfaceTension", "thermalConductivity"],
                "confidence": "measured",
                "basis": {"ref": "AseyevProperties1999"},
                "units": {
                    "surfaceTension": "N/m",
                    "thermalConductivity": "W/(m·K)",
                    "celsius": "°C",
                    "massPercent": "wt%",
                },
                "groups": [
                    {
                        "massPercent": 2.0,
                        "points": [
                            {
                                "celsius": 20.0,
                                "surfaceTension": 0.07,
                                "thermalConductivity": 0.6,
                            }
                        ],
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    ht = tmp_path / "heat-treatment"
    ht.mkdir()
    compounds = tmp_path / "compounds"
    approx = {
        "NaCl": {
            "density": [
                {
                    "model": "aseyev-methods",
                    "path": "models/density/aseyev-methods.json",
                    "confidence": "fitted",
                    "groups": [
                        {
                            "massPercentFrom": 0.0,
                            "massPercentTo": 26.0,
                            "coefficients": {"a0": 1.0},
                        }
                    ],
                }
            ]
        },
        "(HOC2H4)4NBr": {
            "pitzerBeta": [
                {
                    "model": "zemaitis-1986",
                    "path": "models/pitzer-beta/zemaitis-1986.json",
                    "groups": [{"coefficients": {"beta0": -0.0474}}],
                }
            ]
        },
    }
    ids = CompoundIngest.run(solution, ht, compounds, approx)
    assert ids == ["NaCl"]
    assert not (compounds / "(HOC2H4)4NBr.json").exists()
    doc = json.loads((compounds / "NaCl.json").read_text(encoding="utf-8"))
    assert doc["experimental"]["surfaceTension"][0]["groups"][0]["massPercent"] == 2.0
    assert doc["approximations"]["density"] == [
        {"model": "aseyev-methods", "path": "models/density/aseyev-methods.json"}
    ]
    assert "groups" not in doc["approximations"]["density"][0]
