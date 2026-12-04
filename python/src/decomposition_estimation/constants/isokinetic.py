"""
decomposition_estimation.constants.isokinetic — Rate used for Algorithm 2 (Arrhenius isokinetic Td).

Refs: [76] ICTAC2022 (conditions of interest); Arrhenius form as in [74] NSRDS21.
"""
from __future__ import annotations

# First-order rate defining isokinetic Td [s⁻¹] (≈11.5 min half-life).
ISOKINETIC_RATE_S = 1.0e-3

R_J_MOL_K = 8.314462618
"""CODATA-style gas constant [J/(mol·K)] for Arrhenius inversion."""

KCAL_TO_J = 4184.0
"""Thermochemical calorie → joule (exact factor used with NSRDS-21 E in kcal/mol)."""
