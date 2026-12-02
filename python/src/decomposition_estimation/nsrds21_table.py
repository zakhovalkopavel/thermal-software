"""
decomposition_estimation.nsrds21_table — Load OCR'd NSRDS-21 preferred Arrhenius rows.

Refs: [74] NSRDS21
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Sequence

from decomposition_estimation.compound_identity import CompoundIdentity

DEFAULT_NSRDS21_PATH = Path("shared/processed/nsrds21/nsrds21-arrhenius.json")


@dataclass(frozen=True)
class Nsrds21ArrheniusRow:
    """One preferred Arrhenius sheet row after OCR ingest."""

    reaction_id: str
    log10_A_s: float
    E_kcal_mol: float
    page: int
    cas: Optional[str] = None
    compound_id: Optional[str] = None
    name: Optional[str] = None
    formula: Optional[str] = None
    smiles: Optional[str] = None


class Nsrds21Table:
    """Load and index NSRDS-21 Arrhenius entries (empty until OCR populate)."""

    def __init__(self, path: Path = DEFAULT_NSRDS21_PATH) -> None:
        self.path = path
        self.rows: list[Nsrds21ArrheniusRow] = []
        if path.is_file():
            payload = json.loads(path.read_text(encoding="utf-8"))
            self.rows = [Nsrds21Table._parse_row(raw) for raw in payload.get("entries") or []]

    @staticmethod
    def _parse_row(raw: dict[str, Any]) -> Nsrds21ArrheniusRow:
        return Nsrds21ArrheniusRow(
            reaction_id=str(raw["reactionId"]),
            log10_A_s=float(raw["log10A_s"]),
            E_kcal_mol=float(raw["E_kcal_mol"]),
            page=int(raw["page"]),
            cas=raw.get("cas"),
            compound_id=raw.get("compoundId"),
            name=raw.get("name"),
            formula=raw.get("formula"),
            smiles=raw.get("smiles"),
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
    ) -> list[Nsrds21ArrheniusRow]:
        """Match by id/CAS, Hill formula, or NSRDS-21 title aliases (parenthetical names)."""
        formula_list = [f for f in [*(formulas or []), formula] if f]
        name_list = [n for n in [*(names or []), name] if n]
        want_hills = {
            key
            for f in formula_list
            if (key := CompoundIdentity.hill_key(f)) is not None
        }
        want_names = CompoundIdentity.name_aliases(*name_list)
        hits: list[Nsrds21ArrheniusRow] = []
        seen: set[str] = set()
        for row in self.rows:
            if not Nsrds21Table._row_matches(
                row,
                compound_id=compound_id,
                cas=cas,
                want_hills=want_hills,
                want_names=want_names,
            ):
                continue
            if row.reaction_id in seen:
                continue
            seen.add(row.reaction_id)
            hits.append(row)
        return hits

    @staticmethod
    def _row_matches(
        row: Nsrds21ArrheniusRow,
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
        if row_hill and row_hill in want_hills:
            return True
        row_names = CompoundIdentity.name_aliases(row.name)
        if want_names and row_names and (want_names & row_names):
            return True
        return False
