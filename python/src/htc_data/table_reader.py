"""htc_data.table_reader — Turn one source table into sets of one fluid each."""

from __future__ import annotations

from typing import Any

from htc_data.point_completer import PointCompleter
from htc_data.point_reader import PointReader

CONDITION_KEYS = (
    "pressurePa", "bulkSubcoolingK", "bathTemperatureK", "heatFlux_W_m2", "wall", "surfaceFinish",
    "mode", "deposit", "diameterM", "roughnessRz_um", "contactAngleDeg", "heater", "geometry",
)
SURFACE_WALLS = ("steel", "copper", "silver", "nickel")
OXIDE_STATES = {"oxidized": True, "not oxidized": False, "no oxide": False}
MM_PER_M = 1000.0


class TableReader:
    """Read one table with its reviewed map entry."""

    def __init__(self, compound_ids: dict[str, str], wall_ids: dict[str, str]) -> None:
        self._compound_ids = compound_ids
        self._wall_ids = wall_ids
        self._completer = PointCompleter()

    def read(
        self, key: str, table: dict[str, Any], entry: dict[str, Any], ref: str, confidence: str
    ) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        """Return the sets and the parts that were left out."""
        sets: list[dict[str, Any]] = []
        left_out: list[dict[str, Any]] = []
        reader = PointReader(entry.get("columns"))
        for series in self._series(table):
            label = series.get("id") or " ".join(
                str(series[name]) for name in ("liquid", "surface", "diameter_mm", "subcooling_K") if name in series
            )
            reason = entry.get("excludeSeries", {}).get(label)
            if reason:
                left_out.append(self._skipped(key, label, reason, len(series["points"])))
                continue
            base = self._conditions(table, series, entry)
            groups: dict[tuple[str, Any], list[dict[str, Any]]] = {}
            for row in series["points"]:
                if any(row.get(name) != value for name, value in entry.get("keepWhere", {}).items()):
                    left_out.append(self._skipped(key, label, "Not a measured row.", 1))
                    continue
                point = reader.read(row)
                fluid = row.get("liquid") or series.get("liquid") or series.get("fluid") \
                    or entry.get("fluid") or table.get("fluid") or table.get("liquid")
                group = point.get(entry["groupBy"]) if "groupBy" in entry else None
                groups.setdefault((fluid, group), []).append(point)
            for (fluid, group), points in groups.items():
                conditions = dict(base)
                if base.get("wall") in self._wall_ids:
                    conditions["wallCompoundId"] = self._wall_ids[base["wall"]]
                if group is not None:
                    conditions[entry["groupBy"]] = group
                    points = [{k: v for k, v in p.items() if k != entry["groupBy"]} for p in points]
                parts = [key.replace("/", "-").replace("#", "-"), label, "" if group is None else f"{group:.0f}"]
                if len({name for name, _ in groups}) > 1:
                    parts.append(fluid)
                sets.append({
                    "compoundId": self._compound_ids[fluid],
                    "id": "-".join(part.replace(" ", "-") for part in parts if part),
                    "kind": entry["kind"],
                    "ref": ref,
                    "pages": str(table.get("pages") or table.get("page") or ""),
                    **({"figure": table["figure"]} if "figure" in table else {}),
                    "confidence": confidence,
                    "origin": {"table": key, **({"series": label} if label else {})},
                    "conditions": conditions,
                    "points": [self._completer.complete(point, conditions) for point in points],
                })
        return sets, left_out

    @staticmethod
    def _series(table: dict[str, Any]) -> list[dict[str, Any]]:
        if table.get("series"):
            return table["series"]
        return [{"points": table.get("points", [])}]

    @staticmethod
    def _conditions(
        table: dict[str, Any], series: dict[str, Any], entry: dict[str, Any]
    ) -> dict[str, Any]:
        conditions = dict(entry.get("conditions", {}))
        for source in (table, series):
            conditions.update({name: source[name] for name in CONDITION_KEYS if name in source})
            surface = source.get("surface")
            if surface in OXIDE_STATES:
                conditions["oxidized"] = OXIDE_STATES[surface]
            elif surface and any(metal in surface for metal in SURFACE_WALLS) and "vertical" not in surface:
                conditions["wall"] = surface
            elif surface and entry.get("finishFrom") == "surface":
                conditions["surfaceFinish"] = surface
            if "diameter_mm" in source:
                conditions["diameterM"] = source["diameter_mm"] / MM_PER_M
            if "subcooling_K" in source:
                conditions["bulkSubcoolingK"] = source["subcooling_K"]
        return conditions

    @staticmethod
    def _skipped(key: str, label: str, reason: str, count: int) -> dict[str, Any]:
        return {"table": key, **({"series": label} if label else {}), "reason": reason, "points": count}
