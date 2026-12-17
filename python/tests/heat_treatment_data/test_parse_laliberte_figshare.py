"""Laliberté 2009 workbook rows keep measurements and drop fit repeats."""

from __future__ import annotations

import json
import math

import pytest

from heat_treatment_data.parse_laliberte_figshare import LaliberteFigshareDataset
from heat_treatment_data.paths import solution_source_dir
from references import RefKey


class _Grid:
    def __init__(self, name: str, rows: list[list[object]]) -> None:
        self.name = name
        self._rows = rows
        self.nrows = len(rows)
        self.ncols = max((len(row) for row in rows), default=0)

    def cell_value(self, row: int, column: int) -> object:
        if column >= len(self._rows[row]):
            return ""
        value = self._rows[row][column]
        return "" if value is None else value

    def cell_type(self, row: int, column: int) -> int:
        return 0


class _Book:
    def __init__(self, sheets: list[_Grid]) -> None:
        self._sheets = sheets

    def sheets(self) -> list[_Grid]:
        return self._sheets


def _density_book() -> _Book:
    density = _Grid("Density", [
        ["Density of aqueous solutions of NaCl"],
        ["References", 26, "Allred and Woolley"],
        [
            "molality", "molarity", "t / °C", "mass frac", "Density exp / kg/m³",
            "Ref", "App dens exp / kg/m³", "App dens Calc / kg/m³",
            "Density calc / kg/m³", "Density Residual / kg/m³",
            "Square of Density Residual", "Inconsistent based on density",
            "Density of water / kg/m³",
        ],
        [0.1, "", 25, 0.01, 1004.0, 26, 3000.0, 3010.0, 1003.0, 1.0, 1.0, "", 997.0],
        [0.2, "", 25, 0.02, 1010.0, 26, 2800.0, 2810.0, 1009.0, 1.0, 1.0, " ! ", 997.0],
        ["Curve fit for the model Apparent density = (c0*w+c1)/(w+c2+c3*t)*exp(1e-6*(t+c4)^2)"],
        ["c0", "", -0.004],
        ["c1", "", 0.06],
        ["c2", "", 1.0],
        ["c3", "", 0.01],
        ["c4", "", 3300.0],
        ["Min T", "", 0],
        ["Max T", "", 140],
        ["Max w", "", 0.26],
        ["No of points in corr", "", 1],
        ["No of inconsistent points", "", 1],
        [],
        ["Inconsistent data not used (Residual greater than average +/- 4 standard deviations)"],
        [0.3, "", 40, 0.03, 1020.0, 64, "", "", "", "", "", "", ""],
    ])
    return _Book([density])


def test_measured_rows_omit_calculated_columns() -> None:
    record = LaliberteFigshareDataset.from_book(_density_book(), stem="NaCl")
    density = record["properties"]["density"]
    assert record["basis"]["ref"] == RefKey.Laliberte2009.value
    assert density["coefficients"] == {
        "c0": -0.004, "c1": 0.06, "c2": 1.0, "c3": 0.01, "c4": 3300.0,
    }
    assert density["validRange"]["temperatureMaxC"] == 140
    assert len(density["rows"]) == 3
    fitted = density["rows"][0]
    assert fitted["usedInFit"] is True
    assert fitted["densityKgM3"] == 1004.0
    assert fitted["apparentDensityExpKgM3"] == 3000.0
    assert "densityCalcKgM3" not in fitted
    assert "waterDensityKgM3" not in fitted
    assert "printed" not in fitted
    assert density["rows"][1]["usedInFit"] is False
    assert density["rows"][2]["usedInFit"] is False
    assert density["rows"][2]["temperatureC"] == 40
    assert {"number": "26", "text": "Allred and Woolley"} in record["references"]
    assert {"number": "64"} in record["references"]


def _water_density(temperature_c: float) -> float:
    return (
        (
            (
                (
                    (-2.8054253e-10 * temperature_c + 1.0556302e-7) * temperature_c
                    - 4.6170461e-5
                ) * temperature_c
                - 7.9870401e-3
            ) * temperature_c
            + 16.945176
        ) * temperature_c
        + 999.83952
    ) / (1 + 0.01687985 * temperature_c)


def _apparent_density(coefficients: dict[str, float], mass_fraction: float, temperature_c: float) -> float:
    return (
        (coefficients["c0"] * mass_fraction + coefficients["c1"])
        / (mass_fraction + coefficients["c2"] + coefficients["c3"] * temperature_c)
        * math.exp(1e-6 * (temperature_c + coefficients["c4"]) ** 2)
    )


def test_extracted_nacl_matches_workbook_checks() -> None:
    directory = solution_source_dir("laliberte2009")
    path = directory / "NaCl.json"
    if not path.is_file():
        pytest.skip("laliberte2009 extract has not been written")
    record = json.loads(path.read_text(encoding="utf-8"))
    water = json.loads((directory / "water.json").read_text(encoding="utf-8"))
    coefficients = record["properties"]["density"]["coefficients"]
    checks = { (item["property"], item["massFraction"], item["temperatureC"]): item["value"]
               for item in record["checks"] }
    for mass_fraction, temperature_c in ((0.1, 25.0), (0.2, 100.0)):
        rho_water = _water_density(temperature_c)
        apparent = _apparent_density(coefficients, mass_fraction, temperature_c)
        density = 1 / ((1 - mass_fraction) / rho_water + mass_fraction / apparent)
        expected = checks[("density", mass_fraction, temperature_c)]
        assert math.isclose(density, expected, rel_tol=0, abs_tol=1e-9)
    at_25 = next(
        row["heatCapacityKjKgK"]
        for row in water["heatCapacity"]["rows"]
        if row["temperatureC"] == 25
    )
    assert math.isclose(at_25, 4.1819, rel_tol=0, abs_tol=1e-6)
    viscosity = record["properties"]["viscosity"]["coefficients"]
    eta_water = (25 + 245.9996) / ((0.055943 * 25 + 5.284245) * 25 + 137.3664)
    eta_app = math.exp(
        (viscosity["v1"] * 0.1 ** viscosity["v2"] + viscosity["v3"]) / (viscosity["v4"] * 25 + 1)
    ) / (viscosity["v5"] * 0.1 ** viscosity["v6"] + 1)
    assert math.isclose(eta_water ** 0.9 * eta_app ** 0.1, checks[("viscosity", 0.1, 25.0)], rel_tol=0, abs_tol=1e-9)
    heat = record["properties"]["heatCapacity"]["coefficients"]
    apparent_cp = heat["a1"] * math.exp(
        heat["a2"] * 25 + heat["a3"] * math.exp(0.01 * 25) + heat["a4"] * 0.1
    ) + heat["a5"] * 0.1 ** heat["a6"]
    capacity = at_25 * 0.9 + apparent_cp * 0.1
    assert math.isclose(capacity, checks[("heatCapacity", 0.1, 25.0)], rel_tol=0, abs_tol=1e-9)
    mixture = json.loads((directory / "BaCl2-MgCl2.json").read_text(encoding="utf-8"))
    assert [item["formula"] for item in mixture["solutes"]] == ["BaCl2", "MgCl2"]
    assert "coefficients" not in mixture["properties"]["density"]
    assert mixture["properties"]["density"]["rows"][0]["massFraction1"] >= 0
