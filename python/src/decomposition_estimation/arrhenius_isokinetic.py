"""
decomposition_estimation.arrhenius_isokinetic — Algorithm 2: T at k* from sourced A and Ea.

Refs: [74] NSRDS21 (Arrhenius form); [76] ICTAC2022 (evaluate at conditions of interest).
"""
from __future__ import annotations

import math

from decomposition_estimation.constants.isokinetic import (
    ISOKINETIC_RATE_S,
    KCAL_TO_J,
    R_J_MOL_K,
)


class ArrheniusIsokinetic:
    """Static helpers: invert k = A·exp(-Ea/(R·T)) for T at a fixed k*."""

    @staticmethod
    def temperature_K(
        *,
        log10_A_s: float,
        E_kcal_mol: float,
        k_s: float = ISOKINETIC_RATE_S,
    ) -> float:
        """
        Return isokinetic temperature [K] from NSRDS-21-style preferred parameters.

        ``log10_A_s`` is log₁₀(A) with A in s⁻¹; ``E_kcal_mol`` is activation energy in kcal/mol
        as printed on NSRDS-21 sheets.
        """
        if not (math.isfinite(log10_A_s) and math.isfinite(E_kcal_mol) and math.isfinite(k_s)):
            raise ValueError("log10_A_s, E_kcal_mol and k_s must be finite")
        if k_s <= 0:
            raise ValueError("k_s must be positive")
        A = 10.0 ** log10_A_s
        if A <= k_s:
            raise ValueError("A must be greater than k_s for a finite positive T")
        Ea_J = E_kcal_mol * KCAL_TO_J
        return Ea_J / (R_J_MOL_K * math.log(A / k_s))
