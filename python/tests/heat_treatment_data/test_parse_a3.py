"""A3 special-point promotion fixtures."""

from __future__ import annotations

from heat_treatment_data.parse_a3_special_points import parse_a3_special_points


def test_a3_mgcl2_boiling_and_hydrate_junction() -> None:
    docs = {d["id"]: d for d in parse_a3_special_points()}
    boil = docs["a3-mgcl2-boiling-saturated"]
    assert boil["solute"] == "MgCl2"
    assert boil["branch"] == "boiling"
    assert boil["pressure"] == 101325.0
    assert boil["series"][0]["concentration"] == 0.556
    assert abs(boil["series"][0]["temperature"] - (193.0 + 273.15)) < 1e-9
    hyd = docs["a3-mgcl2-hydrate-transitions"]
    six_four = next(p for p in hyd["series"] if abs(p["concentration"] - 0.462) < 1e-9)
    assert abs(six_four["temperature"] - (116.7 + 273.15)) < 1e-9


def test_a3_cacl2_ice_eutectic() -> None:
    docs = {d["id"]: d for d in parse_a3_special_points()}
    ice = docs["a3-cacl2-ice"]
    assert ice["series"][0]["concentration"] == 0.305
    assert abs(ice["series"][0]["temperature"] - (-49.8 + 273.15)) < 1e-9
