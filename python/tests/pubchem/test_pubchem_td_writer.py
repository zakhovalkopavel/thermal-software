"""
Tests for PubChem Td dataset load + compound-data apply (Algorithm 1).
"""
from __future__ import annotations

import json
from pathlib import Path

from pubchem.constants.pubchem_td_apply import PUBCHEM_TD_PROPERTY, PUBCHEM_TD_REF
from pubchem.pubchem_td_dataset import PubchemTdDataset
from pubchem.pubchem_td_writer import PubchemTdWriter


def _write_dataset(path: Path) -> None:
    path.write_text(
        json.dumps(
            {
                "unit": "K",
                "count": 1,
                "entries": [
                    {
                        "compoundId": "demo_compound",
                        "cas": "71-55-6",
                        "name": "demo",
                        "formula": "C2H3Cl3",
                        "decompositionTemperature_K": 533.15,
                        "decompositionTemperatures_K": [533.15, 600.0],
                        "texts": [
                            "Decomposes below 260 °C",
                            "Emits HCl when heated",
                        ],
                    }
                ],
            }
        )
        + "\n",
        encoding="utf-8",
    )


def _write_compound_tree(root: Path) -> Path:
    rel = Path("organic/halogenated/demo.json")
    path = root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {
                "entries": {
                    "71-55-6": {
                        "compoundId": "demo_compound",
                        "name": "demo",
                        "properties": {
                            "boilingPoint": [{"value": 347.0, "ref": "pubchem1302"}],
                        },
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    return rel


def _write_index(path: Path, file_rel: Path) -> None:
    path.write_text(
        json.dumps(
            {
                "compounds": {
                    "demo_compound": {
                        "compoundId": "demo_compound",
                        "file": str(file_rel).replace("\\", "/"),
                        "entry": "71-55-6",
                        "cas": "71-55-6",
                        "name": "demo",
                        "properties": ["boilingPoint"],
                        "refs": ["Yaws2014"],
                    }
                }
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


def test_dataset_parses_primary_alts_and_texts(tmp_path: Path) -> None:
    dataset_path = tmp_path / "decomposition-temperatures.json"
    _write_dataset(dataset_path)
    dataset = PubchemTdDataset(dataset_path)
    assert len(dataset.entries) == 1
    entry = dataset.entries[0]
    assert entry.compound_id == "demo_compound"
    assert entry.primary_K == 533.15
    assert entry.temperatures_K == (533.15, 600.0)
    assert len(entry.texts) == 2


def test_writer_applies_td_citation_and_index(tmp_path: Path) -> None:
    dataset_path = tmp_path / "decomposition-temperatures.json"
    _write_dataset(dataset_path)
    compound_root = tmp_path / "compound-data"
    rel = _write_compound_tree(compound_root)
    index_path = tmp_path / "index.json"
    _write_index(index_path, rel)

    report = PubchemTdWriter(
        dataset=PubchemTdDataset(dataset_path),
        index_path=index_path,
        compound_root=compound_root,
    ).run(dry_run=False)

    assert report.scanned == 1
    assert report.written == 1
    assert report.errors == []

    doc = json.loads((compound_root / rel).read_text(encoding="utf-8"))
    rows = doc["entries"]["71-55-6"]["properties"][PUBCHEM_TD_PROPERTY]
    assert len(rows) == 2
    assert rows[0]["value"] == 533.15
    assert rows[0]["ref"] == PUBCHEM_TD_REF
    assert "Decomposes below 260 °C" in rows[0]["citation"]
    assert "Emits HCl" in rows[0]["citation"]
    assert rows[1]["value"] == 600.0
    assert "citation" not in rows[1]

    index = json.loads(index_path.read_text(encoding="utf-8"))
    meta = index["compounds"]["demo_compound"]
    assert PUBCHEM_TD_PROPERTY in meta["properties"]
    assert PUBCHEM_TD_REF in meta["refs"]


def test_writer_clears_pubchem_td_rows(tmp_path: Path) -> None:
    dataset_path = tmp_path / "decomposition-temperatures.json"
    dataset_path.write_text(json.dumps({"unit": "K", "count": 0, "entries": []}) + "\n", encoding="utf-8")
    compound_root = tmp_path / "compound-data"
    rel = _write_compound_tree(compound_root)
    path = compound_root / rel
    doc = json.loads(path.read_text(encoding="utf-8"))
    doc["entries"]["71-55-6"]["properties"][PUBCHEM_TD_PROPERTY] = [
        {"value": 500.0, "ref": ["CRC95", 12, "crcConstants"]},
        {"value": 533.15, "ref": PUBCHEM_TD_REF, "citation": "Decomposes @ 260 °C"},
    ]
    path.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    index_path = tmp_path / "index.json"
    _write_index(index_path, rel)
    index = json.loads(index_path.read_text(encoding="utf-8"))
    index["compounds"]["demo_compound"]["properties"].append(PUBCHEM_TD_PROPERTY)
    index_path.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")

    report = PubchemTdWriter(
        dataset=PubchemTdDataset(dataset_path),
        index_path=index_path,
        compound_root=compound_root,
        clear_compound_ids={"demo_compound"},
    ).run(dry_run=False)

    assert report.cleared == 1
    rows = json.loads(path.read_text(encoding="utf-8"))["entries"]["71-55-6"]["properties"][
        PUBCHEM_TD_PROPERTY
    ]
    assert rows == [{"value": 500.0, "ref": ["CRC95", 12, "crcConstants"]}]


def test_writer_keeps_non_pubchem_td_and_is_idempotent(tmp_path: Path) -> None:
    dataset_path = tmp_path / "decomposition-temperatures.json"
    _write_dataset(dataset_path)
    compound_root = tmp_path / "compound-data"
    rel = _write_compound_tree(compound_root)
    path = compound_root / rel
    doc = json.loads(path.read_text(encoding="utf-8"))
    doc["entries"]["71-55-6"]["properties"][PUBCHEM_TD_PROPERTY] = [
        {"value": 500.0, "ref": ["CRC95", 12, "crcConstants"], "citation": "handbook"},
    ]
    path.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    index_path = tmp_path / "index.json"
    _write_index(index_path, rel)

    writer = PubchemTdWriter(
        dataset=PubchemTdDataset(dataset_path),
        index_path=index_path,
        compound_root=compound_root,
    )
    first = writer.run(dry_run=False)
    second = writer.run(dry_run=False)
    assert first.written == 1
    assert second.written == 0
    assert second.skipped_unchanged == 1

    rows = json.loads(path.read_text(encoding="utf-8"))["entries"]["71-55-6"]["properties"][
        PUBCHEM_TD_PROPERTY
    ]
    assert rows[0]["value"] == 500.0
    assert rows[0]["ref"] == ["CRC95", 12, "crcConstants"]
    assert rows[1]["ref"] == PUBCHEM_TD_REF
    assert rows[1]["value"] == 533.15
