"""Review id and file stem for a handbook water-salt system.

The stem is the salt-first system name, ``LiCl-H2O``.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from aqueous_phase_diagrams.utils.handbook_system_name import handbook_system_name


def handbook_system_id(formula: str) -> str:
    """``LiCl`` → ``LiCl-H2O``."""
    return handbook_system_name(formula)
