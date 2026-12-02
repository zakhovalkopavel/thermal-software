"""
Typed JSON cells / plain formulas for Stern salt exports.

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.stern_json_values import SternJsonValues


def test_cell_coerces_numbers_and_sci() -> None:
    assert SternJsonValues.cell("298.15") == 298.15
    assert SternJsonValues.cell("400") == 400
    assert SternJsonValues.cell("-48.462") == -48.462
    assert abs(SternJsonValues.cell(r"3.45 \times 10^{-49}") - 3.45e-49) / 3.45e-49 < 1e-9
    assert SternJsonValues.cell("") is None
    assert SternJsonValues.cell(r"J \text{ deg}^{-1}") == "J deg-1"


def test_detex_formula_and_reaction() -> None:
    assert SternJsonValues.formula_token(r"\text{Na}_2\text{CO}_3") == "Na2CO3"
    assert (
        SternJsonValues.detex(
            r"\text{Na}_2\text{CO}_{3(\text{c})} = \text{Na}_2\text{O}_{(\text{c})} "
            r"+ \text{CO}_{2(\text{g})}"
        )
        == "Na2CO3(c) = Na2O(c) + CO2(g)"
    )


def test_rows_are_typed() -> None:
    rows = SternJsonValues.rows(
        [
            ["T", "log K", "K"],
            ["298.15", "-48.462", r"3.45 \times 10^{-49}"],
        ]
    )
    assert rows[0] == ["T", "log K", "K"]
    assert rows[1][0] == 298.15
    assert rows[1][1] == -48.462
    assert isinstance(rows[1][2], float)
