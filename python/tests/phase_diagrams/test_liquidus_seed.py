"""Aqueous Seed: freezing / boiling liquidus branches from crop pixels."""
from __future__ import annotations

from source_extract.review.liquidus_seed import add_liquidus, delete_liquidus


def _binary_session() -> dict:
    return {
        "id": "test-seed",
        "systemId": "h2o-mgcl2",
        "image": {"pageOrigin": [0, 0], "width": 2000, "height": 2000, "path": ""},
        "draft": {
            "components": ["H2O", "MgCl2"],
            "phases": ["ice", "MgCl2·6H2O", "boiling"],
            "liquidus": [],
            "digitization": {
                "axes": {
                    "xComponent": "MgCl2",
                    "otherComponent": "H2O",
                    "x": {"values": [0.0, 50.0], "pixels": [100.0, 600.0]},
                    "y": {"values": [200.0, 0.0], "pixels": [100.0, 1100.0]},
                    "bottomSlope": 0.0,
                    "leftSlope": 0.0,
                    "refPixel": [100.0, 1100.0],
                }
            },
        },
        "undo": [],
        "provenance": {"liquidus": {}},
    }


def test_freezing_seed_uses_solid_phase(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _binary_session()
    add_liquidus(
        session,
        kind="freezing",
        phase="ice",
        image_waypoints=[[100.0, 1100.0], [300.0, 900.0]],
    )
    branch = session["draft"]["liquidus"][0]
    assert branch["phase"] == "ice"
    assert len(branch["points"]) == 2
    assert branch["construction"] == "manual"
    assert len(branch["fits"]) == 1
    assert branch["fits"][0]["degree"] <= 3
    assert abs(branch["points"][0][0] - 0.0) < 0.2
    assert abs(branch["points"][0][1] - 0.0) < 0.2
    assert session["_lastLiquidusBuild"]["kind"] == "freezing"


def test_boiling_seed_forces_boiling_phase(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _binary_session()
    add_liquidus(
        session,
        kind="boiling",
        phase="ice",
        image_waypoints=[[100.0, 600.0], [400.0, 500.0]],
    )
    assert session["draft"]["liquidus"][0]["phase"] == "boiling"


def test_freezing_seed_rejects_boiling_phase(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _binary_session()
    try:
        add_liquidus(
            session,
            kind="freezing",
            phase="boiling",
            image_waypoints=[[100.0, 1100.0], [200.0, 1000.0]],
        )
        raise AssertionError("expected ValueError")
    except ValueError as exc:
        assert "solid phase" in str(exc)


def test_delete_liquidus_removes_branch_and_reindexes(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _binary_session()
    session["draft"]["liquidus"] = [
        {"phase": "ice", "points": [[0.0, 0.0], [10.0, -8.0]]},
        {"phase": "boiling", "points": [[0.0, 100.0], [20.0, 110.0]]},
        {"phase": "MgCl2·6H2O", "points": [[30.0, 20.0], [40.0, 80.0]]},
    ]
    session["provenance"]["liquidus"] = {"0": "auto", "1": "user", "2": "auto"}
    delete_liquidus(session, contour_index=1)
    phases = [branch["phase"] for branch in session["draft"]["liquidus"]]
    assert phases == ["ice", "MgCl2·6H2O"]
    assert session["provenance"]["liquidus"] == {"0": "auto", "1": "auto"}


def test_delete_liquidus_rejects_bad_index(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _binary_session()
    try:
        delete_liquidus(session, contour_index=0)
        raise AssertionError("expected IndexError")
    except IndexError as exc:
        assert "out of range" in str(exc)
