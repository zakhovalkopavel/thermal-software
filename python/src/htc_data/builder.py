"""htc_data.builder — Group every measured heat-transfer table by fluid."""

from __future__ import annotations

import json
import re
from collections import Counter
from typing import Any

from htc_data.paths import HtcDataPaths
from htc_data.table_reader import TableReader

FORMAT_VERSION = 1
UNITS = {
    "wallSuperheatK": "K", "wallTemperatureK": "K", "heatFlux_W_m2": "W/m2", "alpha_W_m2K": "W/(m2*K)",
    "pressurePa": "Pa", "bulkSubcoolingK": "K", "velocity_m_s": "m/s", "diameterM": "m",
    "rPrime": "1",
}


class HtcDataBuilder:
    """Build the fluid files, the index and the list of tables left out."""

    def __init__(self, paths: HtcDataPaths) -> None:
        self._paths = paths

    def build(self) -> dict[str, dict[str, Any]]:
        """Return every output document by its path below ``htc-data``."""
        table_map = self._load(self._paths.table_map)
        reader = TableReader(table_map["compoundIds"], table_map["wallCompoundIds"])
        names = self._load(self._paths.compound_index)["compounds"]
        sets: dict[str, list[dict[str, Any]]] = {}
        unresolved: list[dict[str, Any]] = []
        used: set[str] = set()
        for file in sorted(self._paths.source.glob("*/*.json")):
            document = self._load(file)
            for table in document.get("tables", []):
                key = f"{file.parent.name}/{file.stem}#{table['id']}"
                entry = table_map["tables"].get(key)
                if entry is None:
                    raise KeyError(f"{key} is not in {self._paths.table_map.name}")
                used.add(key)
                if "exclude" in entry:
                    unresolved.append(self._excluded(key, table, entry, table_map["compoundIds"]))
                    continue
                ref = table.get("ref") or document["basis"]["ref"]
                found, left_out = reader.read(key, table, entry, ref, document["confidence"])
                unresolved.extend(left_out)
                for item in found:
                    sets.setdefault(item.pop("compoundId"), []).append(item)
        stale = {key for key, entry in table_map["tables"].items() if not entry.get("pending")} - used
        if stale:
            raise KeyError(f"map entries without a table: {sorted(stale)}")
        return self._documents(sets, unresolved, names)

    @classmethod
    def count(cls, table: dict[str, Any]) -> int:
        """Return the number of stored points of one source table."""
        return len(table.get("points", [])) + sum(len(s["points"]) for s in table.get("series", []))

    @staticmethod
    def dump(document: dict[str, Any]) -> str:
        """Return the stored text of one document."""
        return json.dumps(document, ensure_ascii=False, indent=1) + "\n"

    def _documents(
        self, sets: dict[str, list[dict[str, Any]]], unresolved: list[dict[str, Any]], names: dict[str, Any]
    ) -> dict[str, dict[str, Any]]:
        documents: dict[str, dict[str, Any]] = {}
        fluids: dict[str, Any] = {}
        for compound_id in sorted(sets, key=str.lower):
            if compound_id not in names:
                raise KeyError(f"{compound_id} is not in compound-data")
            path = f"fluids/{self._slug(compound_id)}.json"
            name = names[compound_id]["name"]
            documents[path] = {
                "format": {"id": "htc-data-fluid", "version": FORMAT_VERSION},
                "compoundId": compound_id, "name": name, "units": UNITS, "sets": sets[compound_id],
            }
            fluids[compound_id] = {
                "name": name,
                "file": path,
                "sets": dict(sorted(Counter(item["kind"] for item in sets[compound_id]).items())),
                "points": sum(len(item["points"]) for item in sets[compound_id]),
            }
        documents["index.json"] = {
            "format": {"id": "htc-data-index", "version": FORMAT_VERSION}, "fluids": fluids,
        }
        documents["unresolved.json"] = {
            "format": {"id": "htc-data-unresolved", "version": FORMAT_VERSION}, "tables": unresolved,
        }
        return documents

    def _excluded(
        self, key: str, table: dict[str, Any], entry: dict[str, Any], compound_ids: dict[str, str]
    ) -> dict[str, Any]:
        fluids = [compound_ids[name] for name in entry.get("fluids", [])]
        return {
            "table": key, "reason": entry["exclude"], "points": self.count(table),
            **({"compoundIds": fluids} if fluids else {}),
        }

    @staticmethod
    def _slug(compound_id: str) -> str:
        return re.sub(r"[^a-z0-9]+", "-", compound_id.lower()).strip("-")

    @staticmethod
    def _load(path: Any) -> dict[str, Any]:
        return json.loads(path.read_text(encoding="utf-8"))
