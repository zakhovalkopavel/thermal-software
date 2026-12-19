"""Water-axis constants for freezing and boiling ends of a water-salt diagram.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

WATER_FORMULA = "H2O"
WATER_AXIS_WT = 3.0
FREEZING_T_C = 0.0
BOILING_T_C = 100.0
BOILING_NEAR_C = 15.0
ICE_PHASE = "ice"
BOILING_PHASE = "boiling"
WATER_END_PHASES = (ICE_PHASE, BOILING_PHASE)
