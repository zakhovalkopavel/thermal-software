"""Patch compound-data entries with solutionData links.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from solution_data.json_io import JsonIo


class CompoundDataLink:
    """Add solutionData on matching compound-data entries; keep valid links."""

    @staticmethod
    def run(
        compound_data_dir: Path,
        compounds_dir: Path,
        compound_ids: set[str],
    ) -> dict[str, Any]:
        """Update compound-data JSON files in place.

        A link is valid when ``solutionData`` is set and
        ``compounds/<solutionData>.json`` exists. Valid links are left unchanged.
        """
        report: dict[str, Any] = {
            "linked": [],
            "skippedValid": [],
            "replacedInvalid": [],
            "filesTouched": 0,
        }
        if not compound_data_dir.is_dir():
            return report

        for path in sorted(compound_data_dir.glob("**/*.json")):
            if path.name in {
                "index.json",
                "sources.json",
                "units.json",
                "interactions.json",
                "unresolved.json",
            }:
                continue
            if "inorganic" not in path.parts and "organic" not in path.parts:
                continue
            doc = JsonIo.load(path)
            entries = doc.get("entries")
            if not isinstance(entries, dict):
                continue
            changed = False
            display_formula = doc.get("displayFormula")
            for entry_key, entry in entries.items():
                if not isinstance(entry, dict):
                    continue
                existing = entry.get("solutionData")
                formula = entry.get("formula")
                if not isinstance(formula, str) or not formula:
                    formula = display_formula if isinstance(display_formula, str) else None
                existing_valid = (
                    isinstance(existing, str)
                    and existing
                    and (compounds_dir / f"{existing}.json").is_file()
                )
                if existing_valid:
                    report["skippedValid"].append(
                        {
                            "file": str(path.relative_to(compound_data_dir)),
                            "entry": entry_key,
                            "solutionData": existing,
                        }
                    )
                    continue
                if isinstance(existing, str) and existing and not existing_valid:
                    del entry["solutionData"]
                    changed = True
                    report["replacedInvalid"].append(
                        {
                            "file": str(path.relative_to(compound_data_dir)),
                            "entry": entry_key,
                            "previous": existing,
                            "solutionData": None,
                        }
                    )
                if not isinstance(formula, str) or formula not in compound_ids:
                    continue
                entry["solutionData"] = formula
                changed = True
                report["linked"].append(
                    {
                        "file": str(path.relative_to(compound_data_dir)),
                        "entry": entry_key,
                        "solutionData": formula,
                    }
                )
            if changed:
                JsonIo.dump(path, doc)
                report["filesTouched"] += 1
        return report
