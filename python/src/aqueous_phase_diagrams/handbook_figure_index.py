"""Read boiling and plate flags from the handbook figure index.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class HandbookFigureIndex:
    """Lookup per-figure and per-system flags from ``figure-index.json``."""

    def __init__(self, path: Path | None = None) -> None:
        self._path = path
        self._data: dict[str, Any] | None = None

    def has_boiling(self, figure: int, formula: str | None = None) -> bool | None:
        """Whether this plate may show a boiling curve. ``None`` if unknown."""
        entry = self.figure(figure)
        if entry is not None:
            if "boilingMentioned" in entry:
                return bool(entry["boilingMentioned"])
            kind = str(entry.get("kind") or "")
            # Solubility-only captions with no boiling note never draw a boiling curve.
            if kind == "solubility":
                return False
        if formula:
            system = self.system(formula)
            if system is not None and "boiling" in system:
                return bool(system["boiling"])
        return None

    def closed_volume(self, figure: int) -> bool:
        entry = self.figure(figure)
        return bool(entry and entry.get("closedVolume"))

    def kind(self, figure: int) -> str | None:
        entry = self.figure(figure)
        if entry is None:
            return None
        value = entry.get("kind")
        return str(value) if value is not None else None

    def plate_role(self, figure: int, *, primary: bool) -> str:
        if self.closed_volume(figure):
            return "closedVolume"
        if primary:
            return "atmospheric"
        return "detail"

    def figure(self, number: int) -> dict[str, Any] | None:
        data = self._load()
        if data is None:
            return None
        for item in data.get("figures") or []:
            if int(item.get("figure") or 0) == number:
                return item
        return None

    def system(self, formula: str) -> dict[str, Any] | None:
        data = self._load()
        if data is None:
            return None
        needle = formula.strip()
        for item in data.get("systems") or []:
            if str(item.get("formula") or "") == needle:
                return item
        return None

    def _load(self) -> dict[str, Any] | None:
        if self._data is not None:
            return self._data
        if self._path is None or not self._path.is_file():
            return None
        self._data = json.loads(self._path.read_text(encoding="utf-8"))
        return self._data
