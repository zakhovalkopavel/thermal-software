"""Merge Laliberté 2009 pure-water auxiliaries into compound-data water.

Refs:
  [Laliberte2009]
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from solution_data.json_io import JsonIo


class CompoundDataWaterMerge:
    """Write Laliberté water ρ/η/cp into the H2O compound-data entry."""

    WATER_REL = Path("inorganic/O/H2O-water.json")
    ENTRY_KEYS = ("7732-18-5",)
    FIELD = "laliberte2009"

    @staticmethod
    def run(
        compound_data_dir: Path,
        solution_dir: Path,
    ) -> dict[str, Any]:
        """Merge ``laliberte2009/water.json`` into water; return a short report."""
        src = solution_dir / "laliberte2009" / "water.json"
        report: dict[str, Any] = {
            "status": "skipped",
            "file": str(CompoundDataWaterMerge.WATER_REL),
            "field": CompoundDataWaterMerge.FIELD,
        }
        if not src.is_file():
            report["status"] = "missingSource"
            return report
        path = compound_data_dir / CompoundDataWaterMerge.WATER_REL
        if not path.is_file():
            report["status"] = "missingCompoundData"
            return report

        water = JsonIo.load(src)
        payload = {
            key: water[key]
            for key in ("basis", "notes", "density", "viscosity", "heatCapacity")
            if key in water
        }
        doc = JsonIo.load(path)
        entries = doc.get("entries")
        if not isinstance(entries, dict):
            report["status"] = "badEntries"
            return report

        entry = CompoundDataWaterMerge._water_entry(entries)
        if entry is None:
            report["status"] = "missingWaterEntry"
            return report

        existing = entry.get(CompoundDataWaterMerge.FIELD)
        if existing == payload:
            report["status"] = "unchanged"
            return report

        entry[CompoundDataWaterMerge.FIELD] = payload
        JsonIo.dump(path, doc)
        report["status"] = "merged" if existing is None else "updated"
        return report

    @staticmethod
    def _water_entry(entries: dict[str, Any]) -> dict[str, Any] | None:
        for key in CompoundDataWaterMerge.ENTRY_KEYS:
            row = entries.get(key)
            if isinstance(row, dict) and row.get("compoundId") == "water":
                return row
        for row in entries.values():
            if isinstance(row, dict) and row.get("compoundId") == "water":
                return row
        return None
