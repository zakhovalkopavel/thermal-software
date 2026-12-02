"""Stern equilibrium pressure criterion for Algorithm 3.

Refs:
  [78] SternNSRDS30 — Cs₂CO₃ “decomposition becomes noticeable” near 880 K
       at 2.6×10⁻³ atm; tables routinely cover the ~10⁻³ atm decade.
"""

from __future__ import annotations

# Application policy for catalogue salts: T where Stern K(T)/P(T) = P*.
STERN_NOTICEABLE_P_ATM = 1.0e-3
