"""Reject OCR / table junk that is not a solute formula.

Refs:
  [87] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import re


class FormulaFilter:
    """Decide whether a printed formula string is usable as a solute id."""

    _REJECT = frozenset({
        "(continued)",
        "continued",
        "species",
        "formula",
        "—",
        "-",
        "",
    })
    _HAS_ELEMENT = re.compile(r"[A-Za-z]")

    @staticmethod
    def is_solute(formula: str | None) -> bool:
        if formula is None:
            return False
        text = str(formula).strip()
        if not text:
            return False
        if text.casefold() in FormulaFilter._REJECT:
            return False
        if text.casefold() == "(continued)":
            return False
        # Page-break caption copied as a formula cell.
        if text.startswith("(") and text.endswith(")") and "continued" in text.casefold():
            return False
        if not FormulaFilter._HAS_ELEMENT.search(text):
            return False
        return True
