"""Review name for a handbook water-salt system.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations


def handbook_system_name(formula: str) -> str:
    """``NaCl`` → ``NaCl-H2O``."""
    salt = formula.strip()
    if not salt:
        raise ValueError("formula is empty")
    return f"{salt}-H2O"
