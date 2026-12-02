"""
decomposition_estimation.nsrds21_table — Load OCR'd NSRDS-21 preferred Arrhenius rows.

Refs: [74] NSRDS21
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional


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
        cas: Optional[str],
        formula: Optional[str],
        name: Optional[str],
    ) -> list[Nsrds21ArrheniusRow]:
        """Return all rows that match identity fields (strict: any of id/CAS/name/formula)."""
        hits: list[Nsrds21ArrheniusRow] = []
        for row in self.rows:
            if row.compound_id and row.compound_id == compound_id:
                hits.append(row)
                continue
            if cas and row.cas and row.cas == cas:
                hits.append(row)
                continue
            if name and row.name and row.name.casefold() == name.casefold():
                hits.append(row)
                continue
            if formula and row.formula and row.formula == formula:
                hits.append(row)
        return hits
