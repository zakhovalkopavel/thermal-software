"""
Offline estimated Td writer matching + idempotency.
"""
from __future__ import annotations

import json
from pathlib import Path

from decomposition_estimation.compound_estimate_writer import CompoundEstimateWriter
from decomposition_estimation.nsrds21_table import Nsrds21Table
from decomposition_estimation.stern_table import SternTable


def _seed(tmp_path: Path) -> tuple[Path, Path, Path, Path]:
    compound_root = tmp_path / "compound-data"
    rel = Path("inorganic/Ca/CaCO3-calcium-carbonate.json")
    path = compound_root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "entries": {
                    "471-34-1": {
                        "compoundId": "calcium_carbonate",
                        "name": "calcium carbonate",
                        "properties": {},
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    index_path = tmp_path / "index.json"
    index_path.write_text(
        json.dumps(
            {
                "compounds": {
                    "calcium_carbonate": {
                        "compoundId": "calcium_carbonate",
                        "file": str(rel).replace("\\", "/"),
                        "entry": "471-34-1",
                        "cas": "471-34-1",
                        "name": "calcium carbonate",
                        "displayFormula": "CaCO3",
                        "hill": "CCaO3",
                        "properties": [],
                        "refs": ["CRC95"],
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    stern_path = tmp_path / "stern.json"
    stern_path.write_text(
        json.dumps(
            {
                "ref": "SternNSRDS30",
                "entries": [
                    {
                        "compoundId": "calcium-caco3-p0022",
                        "formula": "CaCO3",
                        "name": "Calcium",
                        "P_star_atm": 0.001,
                        "T_K": 831.9,
                        "page": 14,
                        "ref": "SternNSRDS30",
                        "reaction": "CaCO3(s) = CaO(s) + CO2(g)",
                    }
                ],
            }
        )
        + "\n",
        encoding="utf-8",
    )
    nsrds_path = tmp_path / "nsrds21.json"
    nsrds_path.write_text(
        json.dumps({"ref": "NSRDS21", "entries": []}) + "\n",
        encoding="utf-8",
    )
    return index_path, compound_root, nsrds_path, stern_path


def test_writer_matches_stern_via_hill_and_is_idempotent(tmp_path: Path) -> None:
    index_path, compound_root, nsrds_path, stern_path = _seed(tmp_path)
    writer = CompoundEstimateWriter(
        index_path=index_path,
        compound_root=compound_root,
        nsrds21=Nsrds21Table(nsrds_path),
        stern=SternTable(paths=[stern_path]),
    )
    first = writer.run(dry_run=False)
    second = writer.run(dry_run=False)
    assert first.written == 1
    assert first.written_stern == 1
    assert second.written == 0
    assert second.skipped_unchanged == 1

    doc = json.loads(
        (compound_root / "inorganic/Ca/CaCO3-calcium-carbonate.json").read_text(
            encoding="utf-8",
        )
    )
    rows = doc["entries"]["471-34-1"]["properties"]["estimatedDecompositionTemperature"]
    assert rows[0] == {
        "value": 832,
        "method": "sternEquilibrium",
        "reaction": "CaCO3(s) = CaO(s) + CO2(g)",
        "ref": ["SternNSRDS30", 14],
    }

    index = json.loads(index_path.read_text(encoding="utf-8"))
    meta = index["compounds"]["calcium_carbonate"]
    assert "estimatedDecompositionTemperature" in meta["properties"]
    assert "SternNSRDS30" in meta["refs"]


def test_writer_nsrds21_shape_rounded_with_reaction_title(tmp_path: Path) -> None:
    compound_root = tmp_path / "compound-data"
    rel = Path("organic/alkanes/C2H5NO2-ethyl-nitrite.json")
    path = compound_root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "entries": {
                    "109-95-5": {
                        "compoundId": "ethyl_nitrite",
                        "name": "ethyl nitrite",
                        "properties": {},
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    index_path = tmp_path / "index.json"
    index_path.write_text(
        json.dumps(
            {
                "compounds": {
                    "ethyl_nitrite": {
                        "compoundId": "ethyl_nitrite",
                        "file": str(rel).replace("\\", "/"),
                        "entry": "109-95-5",
                        "name": "ethyl nitrite",
                        "properties": [],
                        "refs": [],
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    nsrds_path = tmp_path / "nsrds21.json"
    nsrds_path.write_text(
        json.dumps(
            {
                "ref": "NSRDS21",
                "entries": [
                    {
                        "reactionId": "nitritoethane-ethyl-nitrite-p0486",
                        "name": "Nitritoethane (ethyl nitrite)",
                        "log10A_s": 16.07,
                        "E_kcal_mol": 40.5,
                        "page": 466,
                    }
                ],
            }
        )
        + "\n",
        encoding="utf-8",
    )
    stern_path = tmp_path / "stern.json"
    stern_path.write_text(
        json.dumps({"ref": "SternNSRDS30", "entries": []}) + "\n",
        encoding="utf-8",
    )
    CompoundEstimateWriter(
        index_path=index_path,
        compound_root=compound_root,
        nsrds21=Nsrds21Table(nsrds_path),
        stern=SternTable(paths=[stern_path]),
    ).run(dry_run=False)
    rows = json.loads(path.read_text(encoding="utf-8"))["entries"]["109-95-5"][
        "properties"
    ]["estimatedDecompositionTemperature"]
    assert rows[0] == {
        "value": 464,
        "method": "nsrds21Arrhenius",
        "reaction": "Nitritoethane (ethyl nitrite)",
        "ref": ["NSRDS21", 466],
    }
