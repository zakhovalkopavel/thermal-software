"""Promote A3 handbook special-point tables + saturated boiling endpoints.

Values are the printed special-point tables on the CaCl₂ / MgCl₂ diagram pages
(pool PNGs; Surya OCR on a3-*-diagram). OCR misreads (e.g. 416.7 for 116.7)
are corrected against the page image / pick-list.

Refs:
  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from references import RefKey

_REF = RefKey.RussianPhaseEquilibriaHandbook.value
_P_ATM = 101325.0


def _point(c_pct: float, t_c: float) -> dict:
    return {"concentration": c_pct / 100.0, "temperature": t_c + 273.15}


def _doc(
    *,
    record_id: str,
    solute: str,
    branch: str,
    series: list[dict],
    page: int,
    pressure: float | None = None,
) -> dict:
    cs = [p["concentration"] for p in series]
    ts = [p["temperature"] for p in series]
    out: dict = {
        "format": {"id": "solution-phase-equilibrium", "version": 1},
        "id": record_id,
        "solute": solute,
        "branch": branch,
        "series": series,
        "validRange": {
            "concentrationMin": min(cs),
            "concentrationMax": max(cs),
            "temperatureMin": min(ts),
            "temperatureMax": max(ts),
        },
        "model": "table",
        "confidence": "measured",
        "ref": _REF,
        "page": page,
    }
    if pressure is not None:
        out["pressure"] = pressure
    return out


def parse_a3_special_points() -> list[dict]:
    """Return SPE documents for MgCl₂ and CaCl₂ special points + boiling ends."""
    docs: list[dict] = []

    # --- MgCl₂ Fig. 47 (printed p. 25) ---
    docs.append(
        _doc(
            record_id="a3-mgcl2-ice",
            solute="MgCl2",
            branch="ice",
            series=[_point(20.6, -33.6)],
            page=25,
        )
    )
    docs.append(
        _doc(
            record_id="a3-mgcl2-hydrate-transitions",
            solute="MgCl2",
            branch="hydrateTransitions",
            series=[
                _point(30.6, -16.3),
                _point(32.2, -16.7),
                _point(34.5, -3.4),
                _point(46.2, 116.7),
                _point(55.8, 181.5),
            ],
            page=25,
        )
    )
    docs.append(
        _doc(
            record_id="a3-mgcl2-boiling-saturated",
            solute="MgCl2",
            branch="boiling",
            series=[_point(55.6, 193.0)],
            page=25,
            pressure=_P_ATM,
        )
    )

    # --- CaCl₂ Fig. 49 (printed p. 26) ---
    docs.append(
        _doc(
            record_id="a3-cacl2-ice",
            solute="CaCl2",
            branch="ice",
            series=[_point(30.5, -49.8)],
            page=26,
        )
    )
    docs.append(
        _doc(
            record_id="a3-cacl2-hydrate-transitions",
            solute="CaCl2",
            branch="hydrateTransitions",
            series=[
                _point(50.2, 29.8),
                _point(56.5, 45.3),
                _point(75.0, 176.0),
            ],
            page=26,
        )
    )
    docs.append(
        _doc(
            record_id="a3-cacl2-boiling-saturated",
            solute="CaCl2",
            branch="boiling",
            series=[_point(75.3, 178.0)],
            page=26,
            pressure=_P_ATM,
        )
    )
    return docs
