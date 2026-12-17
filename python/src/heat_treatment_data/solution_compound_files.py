"""One JSON file per compound for a solution-property source.

Refs:
  [92] Conde2014
  [97] Zemaitis1986
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

_FORMAT_ID = "solution-compound"
_FORMAT_VERSION = 1


class SolutionCompoundFiles:
    """Group correlation rows by solute and replace that source directory."""

    @staticmethod
    def write(directory: Path, docs: list[dict], source: str) -> int:
        grouped: dict[str, list[dict]] = {}
        for doc in docs:
            solute = str(doc["solute"])
            grouped.setdefault(solute, []).append(doc)
        names: dict[str, str] = {}
        for solute in grouped:
            name = SolutionCompoundFiles.file_name(solute)
            if name in names:
                raise ValueError(f"compound file name {name} is used by two solutes")
            names[name] = solute
        directory.mkdir(parents=True, exist_ok=True)
        for name, solute in sorted(names.items()):
            rows = sorted(grouped[solute], key=lambda row: (str(row["property"]), str(row["id"])))
            document = {
                "format": {"id": _FORMAT_ID, "version": _FORMAT_VERSION},
                "id": solute,
                "solute": solute,
                "source": source,
                "correlations": rows,
            }
            SolutionCompoundFiles._dump(directory / name, document)
        for stale in directory.glob("*.json"):
            if stale.name not in names:
                stale.unlink()
        return len(names)

    @staticmethod
    def index_entries(directory: Path, source_dir: str) -> dict[str, dict]:
        """Catalog rows whose paths are relative to ``heat-treatment/``."""
        if not directory.is_dir():
            return {}
        entries: dict[str, dict] = {}
        for path in sorted(directory.glob("*.json")):
            document = json.loads(path.read_text(encoding="utf-8"))
            solute = str(document["solute"])
            source = str(document["source"])
            count = len(document["correlations"])
            noun = "correlation" if count == 1 else "correlations"
            entries[f"{source_dir}/{solute}"] = {
                "path": f"../solution/{source_dir}/{path.name}",
                "kind": _FORMAT_ID,
                "label": f"{source} {solute} ({count} {noun})",
            }
        return entries

    @staticmethod
    def file_name(solute: str) -> str:
        if solute in {"", ".", ".."} or "/" in solute or "\\" in solute:
            raise ValueError(f"solute cannot be a file name: {solute!r}")
        return f"{solute}.json"

    @staticmethod
    def _dump(path: Path, obj: Any) -> None:
        path.write_text(
            json.dumps(obj, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
