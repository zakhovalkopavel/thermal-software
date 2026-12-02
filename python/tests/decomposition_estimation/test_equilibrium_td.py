"""
Algorithm 3 equilibrium Td golden tests (Stern calcite log K).

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

from decomposition_estimation.equilibrium_td import EquilibriumTd
from decomposition_estimation.stern_table import SternTable


def test_equilibrium_td_caco3_noticeable_p() -> None:
    table = [
        {"T_K": 800.0, "logK": -3.430, "K": 3.71e-4, "P_atm": 3.71e-4},
        {"T_K": 900.0, "logK": -2.184, "K": 6.55e-3, "P_atm": 6.55e-3},
        {"T_K": 1000.0, "logK": -1.196, "K": 6.36e-2, "P_atm": 6.36e-2},
        {"T_K": 1100.0, "logK": -0.397, "K": 4.01e-1, "P_atm": 4.01e-1},
        {"T_K": 1200.0, "logK": 0.264, "K": 1.84, "P_atm": 1.84},
    ]
    T = EquilibriumTd.temperature_K_at_P(table, P_atm=1e-3)
    assert T is not None
    assert 800.0 < T < 900.0
    T1 = EquilibriumTd.temperature_K_at_P(table, P_atm=1.0)
    assert T1 is not None
    assert 1100.0 < T1 < 1200.0


def test_stern_table_formula_match(tmp_path) -> None:
    path = tmp_path / "stern-equilibrium.json"
    path.write_text(
        """
{
  "ref": "SternNSRDS30",
  "P_star_atm": 0.001,
  "entries": [
    {
      "saltId": "calcium-caco3-p0023",
      "formula": "CaCO3",
      "name": "Calcium",
      "P_star_atm": 0.001,
      "T_K": 850.0,
      "page": 15,
      "ref": "SternNSRDS30",
      "reaction": "CaCO3(s) = CaO(s) + CO2(g)"
    }
  ]
}
""",
        encoding="utf-8",
    )
    table = SternTable(paths=[path])
    hits = table.match_compound(
        compound_id="caco3",
        cas=None,
        formula="CaCO3",
        name=None,
    )
    assert len(hits) == 1
    assert hits[0].T_K == 850.0

    # Catalogue Hill formula must still match Stern conventional CaCO3.
    hits_hill = table.match_compound(
        compound_id="calcium_carbonate",
        formulas=["CCaO3"],
        names=["calcium carbonate"],
    )
    assert len(hits_hill) == 1

    # With a parseable Stern formula, name-only must not match (avoids CuSO4←Cu2SO4).
    assert (
        table.match_compound(
            compound_id="calcium_carbonate",
            names=["calcium carbonate"],
        )
        == []
    )

    # Elemental calcium must not match the salt section.
    assert (
        table.match_compound(compound_id="calcium", names=["calcium"]) == []
    )


def test_stern_name_expansion_when_formula_missing(tmp_path) -> None:
    path = tmp_path / "stern-equilibrium.json"
    path.write_text(
        """
{
  "ref": "SternNSRDS7",
  "entries": [
    {
      "saltId": "cerium-p0020",
      "formula": "Cerium",
      "name": "Cerium",
      "P_star_atm": 0.001,
      "T_K": 1500.0,
      "page": 10,
      "ref": "SternNSRDS7"
    }
  ]
}
""",
        encoding="utf-8",
    )
    table = SternTable(paths=[path])
    hits = table.match_compound(
        compound_id="cerium_sulfate",
        names=["cerium sulfate"],
    )
    assert len(hits) == 1
    assert hits[0].T_K == 1500.0
