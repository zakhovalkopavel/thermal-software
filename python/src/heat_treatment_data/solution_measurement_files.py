"""
heat_treatment_data.solution_measurement_files — one measurement file per solute.

Pages live on the compound. Composition groups the rows. Several measured
properties share one temperature row when the state matches.

Refs:
  docs/DATASET_ORGANIZATION.md
  docs/api/HEAT_TREATMENT_DATA_SPEC.md
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path
from typing import Any

from heat_treatment_data.solution_compound_files import SolutionCompoundFiles

_FORMAT_ID = "solution-measurement-compound"
_FORMAT_VERSION = 1
_COMPOSITION_KEYS = ("massPercent", "molality")
_STATE_KEYS = ("celsius", "massPercent", "molality", "temperatureK")
_PROPERTY_KEYS = (
    "surfaceTension",
    "thermalConductivity",
    "vaporPressure",
    "waterActivity",
    "osmoticCoefficient",
)
_PROPERTY_UNITS = {
    "surfaceTension": "N/m",
    "thermalConductivity": "W/(m·K)",
    "vaporPressure": "Pa",
    "waterActivity": "1",
    "osmoticCoefficient": "1",
    "molality": "mol/kg",
}
_SOURCE_DIR = {
    "aseyev-properties": "aseyev-properties",
    "aseyev-equilibria": "aseyev-equilibria",
    "matubayasi-2013": "matubayasi2013",
}
_SOURCE_REF = {
    "aseyev-properties": "AseyevProperties1999",
    "aseyev-equilibria": "AseyevEquilibria1999",
    "matubayasi-2013": "Matubayasi2014",
}


class SolutionMeasurementFiles:
    """Build and merge per-compound measurement documents."""

    @staticmethod
    def documents(source_id: str, points: list[dict]) -> dict[str, dict]:
        by_formula: dict[str, list[dict]] = defaultdict(list)
        for point in points:
            by_formula[point["formula"]].append(point)
        return {
            SolutionMeasurementFiles.relative_path(source_id, formula): (
                SolutionMeasurementFiles.document(source_id, formula, group)
            )
            for formula, group in sorted(by_formula.items())
        }

    @staticmethod
    def relative_path(source_id: str, formula: str) -> str:
        directory = _SOURCE_DIR[source_id]
        return f"{directory}/{SolutionCompoundFiles.file_name(formula)}"

    @staticmethod
    def document(source_id: str, formula: str, points: list[dict]) -> dict:
        pages = SolutionMeasurementFiles.pages(points)
        merged = SolutionMeasurementFiles.merge_points_by_state([
            {
                key: value
                for key, value in point.items()
                if key not in {"formula", "page", "pages"}
            }
            for point in points
        ])
        properties = SolutionMeasurementFiles.properties_from_points(merged)
        return {
            "format": {"id": _FORMAT_ID, "version": _FORMAT_VERSION},
            "id": formula,
            "solute": formula,
            "content": "measurements",
            "properties": properties,
            "confidence": "measured",
            "basis": {"ref": _SOURCE_REF[source_id], "pages": pages},
            "units": SolutionMeasurementFiles.units_for_properties(properties),
            "groups": SolutionMeasurementFiles.groups_by_concentration(merged),
        }

    @staticmethod
    def merge_documents(existing: dict, incoming: dict) -> dict:
        formula = str(incoming.get("solute") or incoming.get("id"))
        source_id = SolutionMeasurementFiles.source_id_from_ref(
            str(incoming.get("basis", {}).get("ref", "")),
        )
        points = [
            *SolutionMeasurementFiles.points_from_document(existing),
            *SolutionMeasurementFiles.points_from_document(incoming),
        ]
        for point in points:
            point["formula"] = formula
        return SolutionMeasurementFiles.document(source_id, formula, points)

    @staticmethod
    def points_from_document(document: dict) -> list[dict]:
        formula = str(document.get("solute") or document.get("id") or "")
        points: list[dict] = []
        for group in document.get("groups", []):
            composition = {
                key: group[key]
                for key in _COMPOSITION_KEYS
                if key in group
            }
            for point in group.get("points", []):
                row = {"formula": formula, **composition, **point}
                points.append(row)
        for table in document.get("tables", []):
            for mixture in table.get("mixtures", []):
                mixture_formula = mixture["components"][0]["formula"]
                for point in mixture.get("points", []):
                    points.append({"formula": mixture_formula, **point})
        pages = document.get("basis", {}).get("pages")
        if isinstance(pages, list) and points and all("page" not in point and "pages" not in point for point in points):
            for point in points:
                if len(pages) == 1:
                    point["page"] = pages[0]
                elif pages:
                    point["pages"] = list(pages)
        return points

    @staticmethod
    def source_id_from_ref(ref: str) -> str:
        for source_id, name in _SOURCE_REF.items():
            if name == ref:
                return source_id
        raise ValueError(f"unknown measurement ref {ref!r}")

    @staticmethod
    def groups_by_concentration(points: list[dict]) -> list[dict]:
        by_concentration: dict[tuple[Any, ...], list[dict]] = {}
        order: list[tuple[Any, ...]] = []
        for point in points:
            key = tuple(point.get(name) for name in _COMPOSITION_KEYS)
            if key not in by_concentration:
                by_concentration[key] = []
                order.append(key)
            by_concentration[key].append(point)
        groups: list[dict] = []
        for key in order:
            group: dict[str, Any] = {}
            for name, value in zip(_COMPOSITION_KEYS, key):
                if value is not None:
                    group[name] = value
            rows = []
            for point in by_concentration[key]:
                rows.append({
                    field: value
                    for field, value in point.items()
                    if field not in _COMPOSITION_KEYS
                })
            rows.sort(key=lambda row: (
                row.get("celsius") is None,
                row.get("celsius"),
                row.get("temperatureK") is None,
                row.get("temperatureK"),
            ))
            group["points"] = rows
            groups.append(group)
        groups.sort(key=lambda group: (
            group.get("massPercent") is None,
            group.get("massPercent"),
            group.get("molality") is None,
            group.get("molality"),
        ))
        return groups

    @staticmethod
    def merge_points_by_state(points: list[dict]) -> list[dict]:
        """One printed state is one row; several measured properties share it."""
        merged: dict[tuple, dict] = {}
        order: list[tuple] = []
        for point in points:
            key = tuple(point.get(name) for name in _STATE_KEYS)
            if key not in merged:
                merged[key] = dict(point)
                order.append(key)
                continue
            current = merged[key]
            for field, value in point.items():
                if field in _PROPERTY_KEYS:
                    current[field] = value
                    continue
                if field not in current:
                    current[field] = value
        return [merged[key] for key in order]

    @staticmethod
    def pages(points: list[dict]) -> list[int]:
        found: set[int] = set()
        for point in points:
            if "page" in point:
                found.add(int(point["page"]))
            for page in point.get("pages") or []:
                found.add(int(page))
        return sorted(found)

    @staticmethod
    def properties_from_points(points: list[dict]) -> list[str]:
        found = {
            key
            for point in points
            for key in _PROPERTY_KEYS
            if key in point
        }
        return [key for key in _PROPERTY_KEYS if key in found]

    @staticmethod
    def units_for_properties(properties: list[str]) -> dict[str, str]:
        units = {"celsius": "°C", "massPercent": "wt%", "molality": "mol/kg"}
        for name in properties:
            if name in _PROPERTY_UNITS:
                units[name] = _PROPERTY_UNITS[name]
        return units

    @staticmethod
    def remove_bundle_files(solution_dir: Path, source_ids: set[str]) -> None:
        """Drop the old one-file-per-source measurement bundles."""
        for source_id in source_ids:
            directory = solution_dir / _SOURCE_DIR[source_id]
            for name in (
                "measurements.json",
                "surface-tension-measurements.json",
                "thermal-conductivity-measurements.json",
            ):
                path = directory / name
                if path.is_file():
                    path.unlink()
                    print(f"removed {path}")

    @staticmethod
    def write_merged(path: Path, document: dict) -> dict:
        if path.is_file():
            existing = json.loads(path.read_text(encoding="utf-8"))
            if existing.get("content") == "measurements":
                document = SolutionMeasurementFiles.merge_documents(existing, document)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8")
        return document
