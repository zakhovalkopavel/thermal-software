"""
decomposition_estimation.equilibrium_td — Algorithm 3: T at P* from Stern K(T)/P(T).

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from typing import Optional, Sequence

from decomposition_estimation.constants.stern_pressure import STERN_NOTICEABLE_P_ATM
from stern_nsrds.equilibrium_interpolate import EquilibriumInterpolate
from stern_nsrds.parse_salt_sections import EquilibriumPoint


class EquilibriumTd:
    """Static helper wrapping Stern table interpolation for the offline writer."""

    @staticmethod
    def temperature_K_at_P(
        table: Sequence[EquilibriumPoint] | Sequence[dict],
        *,
        P_atm: float = STERN_NOTICEABLE_P_ATM,
    ) -> Optional[float]:
        points: list[EquilibriumPoint] = []
        for row in table:
            if isinstance(row, EquilibriumPoint):
                points.append(row)
                continue
            points.append(
                EquilibriumPoint(
                    T_K=float(row["T_K"]),
                    logK=row.get("logK"),
                    K=row.get("K"),
                    P_atm=row.get("P_atm"),
                )
            )
        return EquilibriumInterpolate.temperature_K_at_P(points, P_atm=P_atm)
