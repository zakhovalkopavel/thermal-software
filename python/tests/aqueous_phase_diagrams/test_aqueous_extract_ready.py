"""Analyze rebuilds water-salt config and seeds from the crop before extract."""

from __future__ import annotations

import json

from fastapi.testclient import TestClient
from source_extract.jobs.job_record import JobRecord

from aqueous_phase_diagrams.aqueous_extract_ready import AqueousExtractReady
from phase_diagrams.cli.main import main as extract_main
from source_extract.api.app import create_app
from source_extract.api.deps.require_admin import require_admin


def test_extract_writes_a_missing_config_before_the_binary_step(tmp_path, monkeypatch):
    dataset = tmp_path / "aqueous-phase-diagrams"
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "sources.json").write_text('{"sources": {}}\n', encoding="utf-8")
    work.mkdir()
    crops.mkdir()
    seen: list[bool] = []

    def ensure(self, system_id: str) -> None:
        path = self._dataset / "configs" / f"{system_id}.config.json"
        path.write_text("{}\n", encoding="utf-8")

    def extract(args, dataset_dir, registry, work_dir) -> int:
        seen.append((dataset_dir / "configs" / f"{args.system}.config.json").is_file())
        return 0

    monkeypatch.setattr(
        "aqueous_phase_diagrams.aqueous_extract_ready.AqueousExtractReady.ensure",
        ensure,
    )
    monkeypatch.setattr("phase_diagrams.cli.main._cmd_extract", extract)
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_file_rename.HandbookFileRename",
        type("Rename", (), {"__init__": lambda self, **kwargs: None, "run": lambda self: None}),
    )
    code = extract_main(
        [
            "--dataset",
            str(dataset),
            "--work-dir",
            str(work),
            "extract",
            "Ba(NO3)2-H2O",
        ]
    )
    assert code == 0
    assert seen == [True]


def test_extract_reports_the_config_error(tmp_path, monkeypatch):
    dataset = tmp_path / "aqueous-phase-diagrams"
    work = tmp_path / "work"
    (dataset / "configs").mkdir(parents=True)
    (dataset / "sources.json").write_text('{"sources": {}}\n', encoding="utf-8")
    work.mkdir()

    def ensure(self, system_id: str) -> None:
        raise ValueError("x axis labels are not linear")

    monkeypatch.setattr(
        "aqueous_phase_diagrams.aqueous_extract_ready.AqueousExtractReady.ensure",
        ensure,
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.handbook_file_rename.HandbookFileRename",
        type("Rename", (), {"__init__": lambda self, **kwargs: None, "run": lambda self: None}),
    )
    code = extract_main(
        [
            "--dataset",
            str(dataset),
            "--work-dir",
            str(work),
            "extract",
            "Ba(NO3)2-H2O",
        ]
    )
    assert code == 2


def test_pending_batch_writes_a_missing_config(tmp_path):
    dataset = tmp_path / "dataset"
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    (work / "candidates").mkdir(parents=True)
    (dataset / "configs").mkdir(parents=True)
    crops.mkdir()
    (work / "candidates" / "Ba(NO3)2-H2O.json").write_text(
        json.dumps({"liquidus": [], "invariantPoints": []}),
        encoding="utf-8",
    )
    ready = AqueousExtractReady(crop_dir=crops, work_dir=work, dataset_dir=dataset)

    def ensure(system_id: str) -> None:
        (dataset / "configs" / f"{system_id}.config.json").write_text("{}\n", encoding="utf-8")

    ready.ensure = ensure  # type: ignore[method-assign]
    extracted: list[str] = []
    result = ready.run_pending(lambda system_id: extracted.append(system_id) or 0)
    assert extracted == ["Ba(NO3)2-H2O"]
    assert result["extracted"] == ["Ba(NO3)2-H2O"]
    assert (dataset / "configs" / "Ba(NO3)2-H2O.config.json").is_file()


def test_analyze_rebuilds_config_seeds_and_clears_prior_curves(tmp_path, monkeypatch):
    dataset = tmp_path / "dataset"
    work = tmp_path / "work"
    crops = tmp_path / "crops"
    (dataset / "configs").mkdir(parents=True)
    (work / "candidates").mkdir(parents=True)
    (work / "overlays").mkdir(parents=True)
    crops.mkdir()
    system_id = "NaCl-H2O"
    (crops / f"{system_id}.png").write_bytes(b"crop")
    (work / "candidates" / f"{system_id}.json").write_text(
        json.dumps(
            {
                "system": system_id,
                "components": ["H2O", "NaCl"],
                "source": {"figure": "Fig. 37"},
                "liquidus": [{"phase": "ice", "points": [{"x": 1, "y": 2}]}],
                "invariantPoints": [{"id": "old"}],
                "digitization": {"axes": {"x": {"values": [10.0]}}},
            }
        ),
        encoding="utf-8",
    )
    (work / "overlays" / f"{system_id}.png").write_bytes(b"old")
    (dataset / "configs" / f"{system_id}.config.json").write_text(
        json.dumps({"liquidus": [{"phase": "kept"}]}),
        encoding="utf-8",
    )
    rewritten: list[str] = []
    seeded: list[str] = []

    class FakeWriter:
        def rewrite(self, name: str) -> None:
            rewritten.append(name)
            (dataset / "configs" / f"{name}.config.json").write_text(
                json.dumps({"liquidus": []}),
                encoding="utf-8",
            )

    class FakeSeeder:
        def __init__(self, **_kwargs) -> None:
            pass

        def ensure(self, name: str) -> None:
            seeded.append(name)
            path = dataset / "configs" / f"{name}.config.json"
            path.write_text(
                json.dumps({"liquidus": [{"phase": "ice", "from": "end:ice", "to": "j1"}]}),
                encoding="utf-8",
            )

    monkeypatch.setattr(
        "aqueous_phase_diagrams.aqueous_extract_ready.AqueousExtractReady._writer",
        lambda self: FakeWriter(),
    )
    monkeypatch.setattr(
        "aqueous_phase_diagrams.aqueous_extract_ready.AqueousCurveSeeder",
        FakeSeeder,
    )
    ready = AqueousExtractReady(crop_dir=crops, work_dir=work, dataset_dir=dataset)
    ready.ensure(system_id)
    assert rewritten == [system_id]
    assert seeded == [system_id]
    config = json.loads((dataset / "configs" / f"{system_id}.config.json").read_text(encoding="utf-8"))
    assert config["liquidus"][0]["phase"] == "ice"
    draft = json.loads((work / "candidates" / f"{system_id}.json").read_text(encoding="utf-8"))
    assert draft["components"] == ["H2O", "NaCl"]
    assert draft["source"]["figure"] == "Fig. 37"
    assert draft["liquidus"] == []
    assert draft["invariantPoints"] == []
    assert "digitization" not in draft
    assert not (work / "overlays" / f"{system_id}.png").is_file()
    assert (crops / f"{system_id}.png").is_file()


def test_batch_analyze_starts_for_water_salt_and_rejects_minerals(monkeypatch):
    class FakeRunner:
        def submit(self, command_id, params):
            return JobRecord(command_id=command_id, params=params)

    monkeypatch.setattr(
        "source_extract.api.routers.review_analyze.get_runner",
        lambda: FakeRunner(),
    )
    app = create_app()
    app.dependency_overrides[require_admin] = lambda: {"role": "admin"}
    client = TestClient(app)
    started = client.post(
        "/api/v1/review/analyze-batch",
        json={"adapterId": "aqueous-phase-diagrams"},
    )
    assert started.status_code == 200
    job = started.json()["job"]
    assert job["commandId"] == "extract-batch"
    rejected = client.post(
        "/api/v1/review/analyze-batch",
        json={"adapterId": "phase-diagrams"},
    )
    assert rejected.status_code == 400


def test_guest_batch_analyze_stays_blocked():
    client = TestClient(create_app())
    response = client.post(
        "/api/v1/review/analyze-batch",
        json={"adapterId": "aqueous-phase-diagrams"},
    )
    assert response.status_code == 401
