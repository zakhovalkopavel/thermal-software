"""
decomposition_estimation.stern_table — Load Stern equilibrium Td rows for Algorithm 3.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

DEFAULT_STERN7_PATH = Path("shared/processed/stern-nsrds7/stern-equilibrium.json")
DEFAULT_STERN30_PATH = Path("shared/processed/stern-nsrds30/stern-equilibrium.json")

_FORMULA_NORM = re.compile(r"[^A-Za-z0-9]")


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

    @staticmethod
    def _norm_formula(value: Optional[str]) -> Optional[str]:
        if not value:
            return None
        return _FORMULA_NORM.sub("", value)

    def match_compound(
        self,
        *,
        compound_id: str,
        cas: Optional[str],
        formula: Optional[str],
        name: Optional[str],
    ) -> list[SternEquilibriumRow]:
        hits: list[SternEquilibriumRow] = []
        want_f = self._norm_formula(formula)
        for row in self.rows:
            if row.compound_id and row.compound_id == compound_id:
                hits.append(row)
                continue
            if cas and row.cas and row.cas == cas:
                hits.append(row)
                continue
            if want_f and self._norm_formula(row.formula) == want_f:
                hits.append(row)
                continue
            if name and row.name and row.name.casefold() == name.casefold():
                hits.append(row)
        return hits
