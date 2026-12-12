"""Review batch delete: invariants, multi-vertex curves, liquidus vertices."""
from __future__ import annotations

from source_extract.review.contour_points import delete_points_batch


def _session() -> dict:
    return {
        "id": "test-batch-delete",
        "systemId": "h2o-mgcl2",
        "image": {"pageOrigin": [0, 0], "width": 2000, "height": 2000, "path": ""},
        "draft": {
            "components": ["H2O", "MgCl2"],
            "invariantPoints": [
                {"id": "keep", "pixel": [10.0, 10.0]},
                {"id": "drop-a", "pixel": [20.0, 20.0]},
                {"id": "drop-b", "pixel": [30.0, 30.0]},
            ],
            "boundaryCurves": [
                {
                    "polyline_wt": [
                        [0.0, 0.0],
                        [1.0, 1.0],
                        [2.0, 2.0],
                        [3.0, 3.0],
                        [4.0, 4.0],
                    ]
                }
            ],
            "isotherms": [],
            "liquidus": [
                {
                    "phase": "ice",
                    "points": [[0.0, 0.0], [5.0, -4.0], [10.0, -8.0], [15.0, -12.0]],
                },
                {
                    "phase": "boiling",
                    "points": [[0.0, 100.0], [10.0, 101.0]],
                },
            ],
        },
        "nodes": [{"kind": "other"}, {"kind": "drop"}],
        "undo": [],
        "provenance": {
            "points": {"keep": "auto", "drop-a": "auto", "drop-b": "auto"},
            "boundaries": {"0": "auto"},
            "isotherms": {},
            "liquidus": {"0": "auto", "1": "auto"},
        },
    }


def test_batch_delete_removes_every_selected_invariant(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.contour_points.save_session", lambda _s: None
    )
    session = _session()
    delete_points_batch(
        session,
        items=[
            {"type": "invariant", "id": "drop-a"},
            {"type": "invariant", "id": "drop-b"},
        ],
    )
    ids = [p["id"] for p in session["draft"]["invariantPoints"]]
    assert ids == ["keep"]
    assert "drop-a" not in session["provenance"]["points"]
    assert "drop-b" not in session["provenance"]["points"]


def test_batch_delete_keeps_unselected_vertices_when_indices_shift(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.contour_points.save_session", lambda _s: None
    )
    session = _session()
    delete_points_batch(
        session,
        items=[
            {"type": "vertex", "kind": "boundary", "index": 0, "pointIndex": 1},
            {"type": "vertex", "kind": "boundary", "index": 0, "pointIndex": 3},
        ],
    )
    assert session["draft"]["boundaryCurves"][0]["polyline_wt"] == [
        [0.0, 0.0],
        [2.0, 2.0],
        [4.0, 4.0],
    ]


def test_batch_delete_liquidus_vertices_and_short_branch(monkeypatch):
    monkeypatch.setattr(
        "source_extract.review.contour_points.save_session", lambda _s: None
    )
    monkeypatch.setattr(
        "source_extract.review.liquidus_seed.save_session", lambda _s: None
    )
    session = _session()
    delete_points_batch(
        session,
        items=[
            {"type": "vertex", "kind": "liquidus", "index": 0, "pointIndex": 1},
            {"type": "vertex", "kind": "liquidus", "index": 0, "pointIndex": 2},
            {"type": "vertex", "kind": "liquidus", "index": 1, "pointIndex": 0},
        ],
    )
    liquidus = session["draft"]["liquidus"]
    assert len(liquidus) == 1
    assert liquidus[0]["phase"] == "ice"
    assert liquidus[0]["points"] == [[0.0, 0.0], [15.0, -12.0]]
    assert session["provenance"]["liquidus"] == {"0": "user"}
