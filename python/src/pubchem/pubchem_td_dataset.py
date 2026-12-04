"""
pubchem.pubchem_td_dataset — Load ``decomposition-temperatures.json`` for catalogue apply.

Built by ``PubchemDecompositionScan`` / ``make pubchem-decomposition-check``.
Each entry already resolves to a compound-data ``compoundId``.
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional


@dataclass(frozen=True)
class PubchemTdEntry:
    """One scanned PubChem decomposition row ready to write into compound-data."""

    compound_id: str
    primary_K: float
    temperatures_K: tuple[float, ...]
    texts: tuple[str, ...]
    cas: Optional[str] = None
    name: Optional[str] = None
    formula: Optional[str] = None


class PubchemTdDataset:
    """Load and index PubChem Td scan entries by ``compoundId``."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self.entries: list[PubchemTdEntry] = []
        self.by_compound_id: dict[str, PubchemTdEntry] = {}
        if not path.is_file():
            return
        payload = json.loads(path.read_text(encoding="utf-8"))
        for raw in payload.get("entries") or []:
            entry = PubchemTdDataset._parse_entry(raw)
            if entry is None:
                continue
            self.entries.append(entry)
            self.by_compound_id[entry.compound_id] = entry

    @staticmethod
    def _parse_entry(raw: dict[str, Any]) -> Optional[PubchemTdEntry]:
        compound_id = raw.get("compoundId")
        primary = raw.get("decompositionTemperature_K")
        if not compound_id or primary is None:
            return None
        try:
            primary_K = float(primary)
        except (TypeError, ValueError):
            return None
        if not (primary_K > 0):
            return None
        temps: list[float] = []
        seen: set[float] = set()
        for value in [primary_K, *(raw.get("decompositionTemperatures_K") or [])]:
            try:
                T = float(value)
            except (TypeError, ValueError):
                continue
            if T <= 0 or T in seen:
                continue
            seen.add(T)
            temps.append(T)
        if not temps:
            return None
        texts = tuple(
            str(text).strip()
            for text in (raw.get("texts") or [])
            if str(text).strip()
        )
        return PubchemTdEntry(
            compound_id=str(compound_id),
            primary_K=temps[0],
            temperatures_K=tuple(temps),
            texts=texts,
            cas=(str(raw["cas"]) if raw.get("cas") else None),
            name=(str(raw["name"]) if raw.get("name") else None),
            formula=(str(raw["formula"]) if raw.get("formula") else None),
        )
