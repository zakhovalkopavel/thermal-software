"""Interpolate Stern equilibrium T at a pressure criterion from tabulated K/P.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import math
from typing import Optional, Sequence

from stern_nsrds.parse_salt_sections import EquilibriumPoint


class EquilibriumInterpolate:
    """Static helpers: T such that P(T)=P* inside a Stern table (no extrapolation)."""

    @staticmethod
    def temperature_K_at_P(
        table: Sequence[EquilibriumPoint],
        *,
        P_atm: float,
    ) -> Optional[float]:
        """
        Return T [K] where equilibrium pressure equals ``P_atm``.

        Uses linear interpolation of log₁₀(P) vs 1/T between adjacent points that
        bracket ``log₁₀(P*)``. Returns None if P* is outside the tabulated range
        or the table is unusable — never extrapolates.
        """
        if P_atm <= 0 or not math.isfinite(P_atm):
            raise ValueError("P_atm must be a positive finite pressure")
        pts: list[tuple[float, float]] = []
        for row in table:
            P = row.P_atm if row.P_atm is not None else row.K
            if P is None or P <= 0 or not math.isfinite(P):
                if row.logK is not None and math.isfinite(row.logK):
                    P = 10.0 ** row.logK
                else:
                    continue
            if P <= 0:
                continue
            pts.append((row.T_K, math.log10(P)))
        if len(pts) < 2:
            return None
        pts.sort(key=lambda x: x[0])
        target = math.log10(P_atm)
        for (T1, log1), (T2, log2) in zip(pts, pts[1:]):
            lo, hi = (log1, log2) if log1 <= log2 else (log2, log1)
            if not (lo <= target <= hi):
                continue
            if abs(log2 - log1) < 1e-15:
                return T1 if abs(log1 - target) < 1e-12 else None
            # Interpolate in 1/T vs logP (van’t Hoff-ish)
            inv1 = 1.0 / T1
            inv2 = 1.0 / T2
            frac = (target - log1) / (log2 - log1)
            inv = inv1 + frac * (inv2 - inv1)
            if inv <= 0:
                return None
            return 1.0 / inv
        return None
