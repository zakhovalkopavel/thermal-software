"""
decomposition_estimation.stern_table — Load Stern equilibrium Td rows for Algorithm 3.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Sequence

from decomposition_estimation.compound_identity import CompoundIdentity

DEFAULT_STERN7_PATH = Path("shared/processed/stern-nsrds7/stern-equilibrium.json")
DEFAULT_STERN30_PATH = Path("shared/processed/stern-nsrds30/stern-equilibrium.json")


@dataclass(frozen=True)
class SternEquilibriumRow:
    salt_id: str
    T_K: float
    P_star_atm: float
    page: int
    ref: str
    formula: Optional[str] = None
    name: Optional[str] = None
    cas: Optional[str] = None
    compound_id: Optional[str] = None
    reaction: Optional[str] = None
    T_1atm_K: Optional[float] = None


class SternTable:
    """Load and index Stern equilibrium entries (empty until OCR + build)."""

    def __init__(self, paths: list[Path] | None = None) -> None:
        self.paths = paths or [DEFAULT_STERN7_PATH, DEFAULT_STERN30_PATH]
        self.rows: list[SternEquilibriumRow] = []
        for path in self.paths:
            if not path.is_file():
                continue
            payload = json.loads(path.read_text(encoding="utf-8"))
            for raw in payload.get("entries") or []:
                row = SternTable._parse_row(raw)
                if row is not None:
                    self.rows.append(row)

    @staticmethod
    def _parse_row(raw: dict[str, Any]) -> Optional[SternEquilibriumRow]:
        T = raw.get("T_K")
        if T is None:
            return None
        page = raw.get("page")
        if page is None:
            pages = raw.get("pdfPages") or [0]
            page = pages[0]
        compound_id = raw.get("compoundId") or raw.get("saltId")
        if compound_id is None:
            return None
        return SternEquilibriumRow(
            salt_id=str(compound_id),
            T_K=float(T),
            P_star_atm=float(raw.get("P_star_atm") or 1e-3),
            page=int(page),
            ref=str(raw.get("ref") or "SternNSRDS30"),
            formula=raw.get("formula"),
            name=raw.get("name"),
            cas=raw.get("cas"),
            compound_id=str(compound_id),
            reaction=raw.get("reaction"),
            T_1atm_K=(
                float(raw["T_1atm_K"]) if raw.get("T_1atm_K") is not None else None
            ),
        )

    def match_compound(
        self,
        *,
        compound_id: str,
        cas: Optional[str] = None,
        formula: Optional[str] = None,
        name: Optional[str] = None,
        formulas: Sequence[str] | None = None,
        names: Sequence[str] | None = None,
    ) -> list[SternEquilibriumRow]:
        """Match by id/CAS, Hill formula, or Stern metal→salt name expansion."""
        formula_list = [f for f in [*(formulas or []), formula] if f]
        name_list = [n for n in [*(names or []), name] if n]
        want_hills = {
            key
            for f in formula_list
            if (key := CompoundIdentity.hill_key(f)) is not None
        }
        want_names = CompoundIdentity.name_aliases(*name_list)
        hits: list[SternEquilibriumRow] = []
        seen: set[str] = set()
        for row in self.rows:
            if not SternTable._row_matches(
                row,
                compound_id=compound_id,
                cas=cas,
                want_hills=want_hills,
                want_names=want_names,
            ):
                continue
            key = row.salt_id
            if key in seen:
                continue
            seen.add(key)
            hits.append(row)
        return hits

    @staticmethod
    def _row_matches(
        row: SternEquilibriumRow,
        *,
        compound_id: str,
        cas: Optional[str],
        want_hills: set[str],
        want_names: frozenset[str],
    ) -> bool:
        if row.compound_id and row.compound_id == compound_id:
            return True
        if cas and row.cas and row.cas == cas:
            return True
        row_hill = CompoundIdentity.hill_key(row.formula)
        if row_hill is not None:
            # Parseable Stern formula → match by composition only (avoid CuSO4←Cu2SO4 via "Copper").
            return bool(want_hills and row_hill in want_hills)
        salt_names = CompoundIdentity.stern_salt_names(row.name, row.ref)
        if want_names and salt_names and (want_names & salt_names):
            return True
        return False
