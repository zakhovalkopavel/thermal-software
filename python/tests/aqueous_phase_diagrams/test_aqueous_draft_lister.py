"""One salt row groups primary and sibling plate drafts."""

from __future__ import annotations

import json
from pathlib import Path

from aqueous_phase_diagrams.aqueous_draft_lister import AqueousDraftLister


def _write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_lister_groups_sibling_plate_under_one_salt(tmp_path: Path) -> None:
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    _write(
        work / "candidates" / "KNO3-H2O.json",
        {
            "system": "KNO3-H2O",
            "components": ["H2O", "KNO3"],
            "source": {
                "figure": "Fig. 390",
                "plateRole": "atmospheric",
                "closedVolume": False,
                "hasBoiling": True,
            },
            "liquidus": [{"points": [[0, 0]]}],
        },
    )
    _write(
        work / "candidates" / "KNO3-H2O-f391.json",
        {
            "system": "KNO3-H2O",
            "components": ["H2O", "KNO3"],
            "source": {
                "figure": "Fig. 391",
                "plateRole": "closedVolume",
                "closedVolume": True,
                "hasBoiling": True,
            },
            "liquidus": [],
        },
    )
    (work / "overlays").mkdir(parents=True)
    (work / "overlays" / "KNO3-H2O.png").write_bytes(b"x")
    (work / "overlays" / "KNO3-H2O-f391.png").write_bytes(b"y")

    rows = AqueousDraftLister(work_root=work, dataset_root=dataset).list_systems()
    assert len(rows) == 1
    row = rows[0]
    assert row["id"] == "KNO3-H2O"
    assert row["activeDraftId"] == "KNO3-H2O"
    assert [plate["draftId"] for plate in row["plates"]] == ["KNO3-H2O", "KNO3-H2O-f391"]
    assert row["plates"][1]["closedVolume"] is True
    assert "Closed" in row["plates"][1]["label"]

    resolved = AqueousDraftLister(work_root=work, dataset_root=dataset).resolve(
        "KNO3-H2O",
        preferred="KNO3-H2O-f391",
    )
    assert resolved["id"] == "KNO3-H2O-f391"
    assert resolved["saltId"] == "KNO3-H2O"
    assert len(resolved["plates"]) == 2
