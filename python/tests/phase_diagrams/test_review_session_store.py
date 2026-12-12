"""Water-salt review sessions stay in the adapter work root after an edit."""
from __future__ import annotations

import json
from pathlib import Path

from source_extract.adapters.adapter_roots import AdapterRoots
from source_extract.review import session_persist


class _Adapter:
    def __init__(self, adapter_id: str, work: Path) -> None:
        self.adapter_id = adapter_id
        self._work = work

    def roots(self) -> AdapterRoots:
        return AdapterRoots(current=self._work, work=self._work, history=self._work)


class _Registry:
    def __init__(self, adapters: list[_Adapter]) -> None:
        self._adapters = {adapter.adapter_id: adapter for adapter in adapters}

    def get(self, adapter_id: str) -> _Adapter:
        return self._adapters[adapter_id]

    def list(self) -> list[_Adapter]:
        return list(self._adapters.values())


def _write(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_load_prefers_the_adapter_session_over_a_shadow_copy(tmp_path, monkeypatch):
    mineral = tmp_path / "phase-diagrams"
    aqueous = tmp_path / "aqueous"
    session_id = "sess-mgcl2"
    shadow = {
        "id": session_id,
        "adapterId": "aqueous-phase-diagrams",
        "draft": {"liquidus": []},
    }
    owned = {
        "id": session_id,
        "adapterId": "aqueous-phase-diagrams",
        "draft": {"liquidus": [{"phase": "ice", "points": [[0.0, 0.0], [20.6, -33.6]]}]},
    }
    _write(mineral / "review-sessions" / f"{session_id}.json", shadow)
    _write(aqueous / "review-sessions" / f"{session_id}.json", owned)
    registry = _Registry([
        _Adapter("phase-diagrams", mineral),
        _Adapter("aqueous-phase-diagrams", aqueous),
    ])
    monkeypatch.setattr("source_extract.adapters.adapter_registry.get_registry", lambda: registry)
    monkeypatch.setenv("SE_WORK_ROOT", str(mineral))

    loaded = session_persist.load_session(session_id)
    assert loaded["draft"]["liquidus"][0]["phase"] == "ice"


def test_save_writes_the_session_into_its_adapter_work_root(tmp_path, monkeypatch):
    mineral = tmp_path / "phase-diagrams"
    aqueous = tmp_path / "aqueous"
    registry = _Registry([
        _Adapter("phase-diagrams", mineral),
        _Adapter("aqueous-phase-diagrams", aqueous),
    ])
    monkeypatch.setattr("source_extract.adapters.adapter_registry.get_registry", lambda: registry)
    monkeypatch.setenv("SE_WORK_ROOT", str(mineral))
    monkeypatch.setattr(session_persist, "_build_view", lambda session: {"liquidus": session["draft"]["liquidus"]})
    monkeypatch.setattr(session_persist, "_persist_live_overlay", lambda session: None)

    session = {
        "id": "sess-mgcl2",
        "adapterId": "aqueous-phase-diagrams",
        "draft": {"liquidus": [{"phase": "boiling", "points": [[0.0, 96.0], [54.0, 160.0]]}]},
    }
    session_persist.save_session(session)

    saved = aqueous / "review-sessions" / "sess-mgcl2.json"
    assert saved.is_file()
    assert not (mineral / "review-sessions" / "sess-mgcl2.json").exists()
    assert json.loads(saved.read_text())["draft"]["liquidus"][0]["phase"] == "boiling"
