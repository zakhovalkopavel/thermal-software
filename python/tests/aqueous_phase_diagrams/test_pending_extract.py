"""Batch extract runs only for water-salt drafts with no curves."""

from __future__ import annotations

import json
from pathlib import Path

from aqueous_phase_diagrams.pending_extract import PendingExtract


def _write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_batch_extracts_only_pending_systems_that_have_a_config(tmp_path: Path) -> None:
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    _write(
        work / "candidates" / "h2o-mgcl2.json",
        {"liquidus": [{"points": [[0.0, 0.0]]}], "invariantPoints": []},
    )
    _write(work / "candidates" / "h2o-nacl.json", {"liquidus": [], "invariantPoints": []})
    _write(work / "candidates" / "h2o-licl.json", {"liquidus": [], "invariantPoints": []})
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "h2o-nacl.config.json").write_text("{}", encoding="utf-8")
    seen: list[str] = []

    def extract(system_id: str) -> int:
        seen.append(system_id)
        return 0

    result = PendingExtract(work_dir=work, dataset_dir=dataset, extract=extract).run()
    assert seen == ["h2o-nacl"]
    assert result["extracted"] == ["h2o-nacl"]
    assert result["missingConfig"] == ["h2o-licl"]
    assert result["failed"] == []
    assert "h2o-mgcl2" not in result["missingConfig"]


def test_batch_writes_a_missing_config_and_then_extracts(tmp_path: Path) -> None:
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    _write(work / "candidates" / "h2o-nacl.json", {"liquidus": [], "invariantPoints": []})
    (dataset / "configs").mkdir(parents=True)
    seen: list[str] = []
    rebuilt: list[str] = []

    def ensure(system_id: str) -> None:
        rebuilt.append(system_id)
        (dataset / "configs" / f"{system_id}.config.json").write_text("{}", encoding="utf-8")

    def extract(system_id: str) -> int:
        seen.append(system_id)
        return 0

    result = PendingExtract(
        work_dir=work,
        dataset_dir=dataset,
        extract=extract,
        ensure_config=ensure,
    ).run()
    assert rebuilt == ["h2o-nacl"]
    assert seen == ["h2o-nacl"]
    assert result["extracted"] == ["h2o-nacl"]
    assert result["missingConfig"] == []
    assert result["failed"] == []


def test_batch_rebuilds_an_existing_config_before_extract(tmp_path: Path) -> None:
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    _write(work / "candidates" / "h2o-nacl.json", {"liquidus": [], "invariantPoints": []})
    (dataset / "configs").mkdir(parents=True)
    (dataset / "configs" / "h2o-nacl.config.json").write_text(
        json.dumps({"liquidus": [{"phase": "stale"}]}),
        encoding="utf-8",
    )
    rebuilt: list[str] = []

    def ensure(system_id: str) -> None:
        rebuilt.append(system_id)
        (dataset / "configs" / f"{system_id}.config.json").write_text(
            json.dumps({"liquidus": []}),
            encoding="utf-8",
        )

    result = PendingExtract(
        work_dir=work,
        dataset_dir=dataset,
        extract=lambda system_id: 0,
        ensure_config=ensure,
    ).run()
    assert rebuilt == ["h2o-nacl"]
    assert result["extracted"] == ["h2o-nacl"]
    assert result["failed"] == []


def test_axes_without_liquidus_points_stay_pending(tmp_path: Path) -> None:
    work = tmp_path / "work"
    dataset = tmp_path / "dataset"
    _write(
        work / "candidates" / "h2o-nacl.json",
        {"liquidus": [], "invariantPoints": [], "digitization": {"axes": {"xComponent": "NaCl"}}},
    )
    seen: list[str] = []

    result = PendingExtract(
        work_dir=work,
        dataset_dir=dataset,
        extract=lambda system_id: seen.append(system_id) or 0,
    ).run()
    assert seen == []
    assert result["pending"] == 1
    assert result["missingConfig"] == ["h2o-nacl"]
