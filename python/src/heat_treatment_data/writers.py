"""Write heat-treatment JSON records and rebuild index.json.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path
from typing import Any

KIND_DIRS = {
    "water-salt-solution": "water-salt-solutions",
    "quench-cooling-time-table": "cooling-time-tables",
    "quenchant-model-parameter": "quenchant-model-parameters",
    "quench-cooling-curve": "cooling-curves",
    "quench-htc-profile": "htc-profiles",
    "cct-diagram": "cct-diagrams",
    "solution-phase-equilibrium": "solution-phase-equilibrium",
}

PROMOTED_KINDS = (
    "water-salt-solution",
    "quench-cooling-time-table",
    "quenchant-model-parameter",
    "solution-phase-equilibrium",
)

# Hand-written solution files. heat-treatment-build must not drop their catalog entries.
PRESERVED_INDEX_KINDS = frozenset({
    "solution-conductivity-model",
    "solution-surface-tension-model",
})


def _dump(path: Path, obj: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def clear_kind_dir(processed: Path, kind: str) -> None:
    folder = processed / KIND_DIRS[kind]
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True, exist_ok=True)


def write_record(processed: Path, kind: str, record: dict, *, label: str) -> dict:
    """Write one record JSON; return index entry meta."""
    record_id = record["id"]
    rel = f"{KIND_DIRS[kind]}/{record_id}.json"
    _dump(processed / rel, record)
    return {"path": rel, "kind": kind, "label": label}


def load_or_empty_index(processed: Path) -> dict:
    path = processed / "index.json"
    if path.is_file():
        index = json.loads(path.read_text(encoding="utf-8"))
    else:
        index = {"format": {"id": "heat-treatment-index", "version": 1}, "kinds": {}}
    kinds = index.setdefault("kinds", {})
    for stale in list(kinds):
        if stale not in KIND_DIRS and stale not in PRESERVED_INDEX_KINDS:
            del kinds[stale]
    for kind in KIND_DIRS:
        kinds.setdefault(kind, {"entries": {}})
    return index


def write_index(processed: Path, index: dict) -> None:
    _dump(processed / "index.json", index)


def replace_kind_entries(
    index: dict,
    kind: str,
    entries: dict[str, dict],
) -> None:
    if "kinds" not in index:
        index["kinds"] = {}
    index["kinds"][kind] = {"entries": entries}
