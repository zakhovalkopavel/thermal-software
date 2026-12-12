"""SOLUTION_REGISTRY formulas accepted from A2 OCR (no LiCl).

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

# Formula token as printed in the handbook → conventional id (matches SolutionSoluteId values).
A2_SOLUTE_TOKENS: dict[str, str] = {
    "CaCl2": "CaCl2",
    "MgCl2": "MgCl2",
    "K2CO3": "K2CO3",
    "KCl": "KCl",
    "KNO3": "KNO3",
    "Na2CO3": "Na2CO3",
    "NaCl": "NaCl",
    "NaOH": "NaOH",
    "NaNO3": "NaNO3",
}

A2_PAGES: tuple[int, ...] = (4, 11, 15, 16, 17, 21, 22)
A2_T_K = 293.15
