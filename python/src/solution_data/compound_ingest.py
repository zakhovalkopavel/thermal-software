"""Merge experimental series into compounds/<formula>.json by property.

Experimental and approximation data are keyed by property; concentration
groups hold the points or coefficients for that composition range.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import copy
from pathlib import Path
from typing import Any

from solution_data.formula_filter import FormulaFilter
from solution_data.json_io import JsonIo
from solution_data.model_ingest import ApproxIndex


class CompoundIngest:
    """Assemble per-compound experimental blocks and write compound files."""

    SKIP_STEMS = frozenset({
        "coefficients",
        "water",
        "references",
        "checkpoints",
        "measurements",
        "conductivity-viscosity",
        "thermal-conductivity",
    })

    POINT_META = frozenset({"celsius", "temperatureK", "temperature", "pressure"})

    @staticmethod
    def run(
        solution_dir: Path,
        heat_treatment_dir: Path,
        compounds_dir: Path,
        approximations: ApproxIndex,
    ) -> list[str]:
        """Write compound files; return sorted compound ids."""
        compounds_dir.mkdir(parents=True, exist_ok=True)
        # formula -> property -> list of source blocks
        experimental: dict[str, dict[str, list[dict[str, Any]]]] = {}

        CompoundIngest._aseyev_measurements(
            solution_dir / "aseyev-properties", experimental, "aseyev-properties"
        )
        CompoundIngest._aseyev_measurements(
            solution_dir / "aseyev-equilibria", experimental, "aseyev-equilibria"
        )
        CompoundIngest._matubayasi_measurements(
            solution_dir / "matubayasi2013", experimental
        )
        CompoundIngest._laliberte_cooper_rows(solution_dir / "density", experimental)
        CompoundIngest._laliberte_2009_rows(solution_dir / "laliberte2009", experimental)
        CompoundIngest._magomedov_measurements(
            solution_dir / "magomedov1998", experimental
        )
        CompoundIngest._water_salt_solutions(
            heat_treatment_dir / "water-salt-solutions", experimental
        )
        CompoundIngest._phase_equilibrium(
            heat_treatment_dir / "solution-phase-equilibrium", experimental
        )

        # Compound files are for measured series. Model coefficients live only under
        # models/<property>/<model>.json (including Zemaitis / Aseyev fits with no
        # measurements). Approximations here are discovery links into those files.
        ids = sorted(experimental, key=lambda value: (value.lower(), value))
        written: list[str] = []
        for compound_id in ids:
            exp = experimental[compound_id]
            if not exp:
                continue
            approx_links = CompoundIngest._approximation_links(
                approximations.get(compound_id, {})
            )
            payload = {
                "format": {"id": "solution-data-compound", "version": 1},
                "id": compound_id,
                "solute": compound_id,
                "experimental": CompoundIngest._sorted_property_map(exp),
                "approximations": approx_links,
            }
            JsonIo.dump(compounds_dir / f"{compound_id}.json", payload)
            written.append(compound_id)
        return written

    @staticmethod
    def _approximation_links(
        by_property: dict[str, list[dict[str, Any]]],
    ) -> dict[str, list[dict[str, str]]]:
        """Keep model/path links only — coefficient bodies stay in models/."""
        links: dict[str, list[dict[str, str]]] = {}
        for property_id in sorted(by_property):
            rows: list[dict[str, str]] = []
            seen: set[tuple[str, str]] = set()
            for block in by_property[property_id]:
                model = str(block.get("model") or "")
                path = str(block.get("path") or "")
                if not model or not path:
                    continue
                key = (model, path)
                if key in seen:
                    continue
                seen.add(key)
                rows.append({"model": model, "path": path})
            if rows:
                links[property_id] = rows
        return links

    @staticmethod
    def _sorted_property_map(
        by_property: dict[str, list[dict[str, Any]]],
    ) -> dict[str, list[dict[str, Any]]]:
        return {
            property_id: by_property[property_id]
            for property_id in sorted(by_property)
        }

    @staticmethod
    def _append_property(
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
        formula: str,
        property_id: str,
        block: dict[str, Any],
    ) -> None:
        experimental.setdefault(formula, {}).setdefault(property_id, []).append(block)

    @staticmethod
    def _split_measurement_groups(
        groups: list[dict[str, Any]],
        property_ids: list[str],
    ) -> dict[str, list[dict[str, Any]]]:
        """Split multi-property concentration groups into one series per property."""
        by_property: dict[str, list[dict[str, Any]]] = {pid: [] for pid in property_ids}
        for group in groups:
            concentration = {
                key: value
                for key, value in group.items()
                if key in {"massPercent", "molality", "concentration", "massFraction"}
            }
            points = group.get("points") or []
            for property_id in property_ids:
                property_points = []
                for point in points:
                    if property_id not in point or point[property_id] is None:
                        continue
                    row = {
                        key: value
                        for key, value in point.items()
                        if key in CompoundIngest.POINT_META or key == property_id
                    }
                    property_points.append(row)
                if not property_points and property_id not in group:
                    continue
                out_group = dict(concentration)
                if property_points:
                    out_group["points"] = property_points
                elif property_id in group:
                    out_group[property_id] = group[property_id]
                by_property[property_id].append(out_group)
        return {key: value for key, value in by_property.items() if value}

    @staticmethod
    def _aseyev_measurements(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
        source: str,
    ) -> None:
        if not folder.is_dir():
            return
        for path in sorted(folder.glob("*.json")):
            if path.stem in CompoundIngest.SKIP_STEMS:
                continue
            doc = JsonIo.load(path)
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            if not FormulaFilter.is_solute(formula):
                continue
            property_ids = [str(p) for p in (doc.get("properties") or [])]
            if not property_ids:
                continue
            split = CompoundIngest._split_measurement_groups(
                doc.get("groups") or [], property_ids
            )
            units = doc.get("units") or {}
            for property_id, groups in split.items():
                property_units = {
                    key: value
                    for key, value in units.items()
                    if key in {property_id, "celsius", "massPercent", "molality"}
                }
                CompoundIngest._append_property(
                    experimental,
                    formula,
                    property_id,
                    {
                        "source": source,
                        "confidence": doc.get("confidence", "measured"),
                        "basis": doc.get("basis"),
                        "units": property_units,
                        "groups": groups,
                    },
                )

    @staticmethod
    def _matubayasi_measurements(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        if not folder.is_dir():
            return
        for path in sorted(folder.glob("*.json")):
            if path.stem in CompoundIngest.SKIP_STEMS:
                continue
            doc = JsonIo.load(path)
            if doc.get("content") == "coefficients":
                continue
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            property_ids = [str(p) for p in (doc.get("properties") or ["surfaceTension"])]
            split = CompoundIngest._split_measurement_groups(
                doc.get("groups") or [], property_ids
            )
            units = doc.get("units") or {}
            for property_id, groups in split.items():
                CompoundIngest._append_property(
                    experimental,
                    formula,
                    property_id,
                    {
                        "source": "matubayasi2013",
                        "confidence": doc.get("confidence", "measured"),
                        "basis": doc.get("basis"),
                        "units": {
                            key: value
                            for key, value in units.items()
                            if key in {property_id, "celsius", "molality", "massPercent"}
                        },
                        "groups": groups,
                    },
                )

    @staticmethod
    def _laliberte_cooper_rows(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        if not folder.is_dir():
            return
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            rows = doc.get("rows")
            if not rows:
                continue
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            groups = CompoundIngest._rows_to_concentration_groups(
                rows,
                concentration_keys=("massFraction", "molality"),
                property_key="densityKgM3",
                property_id="density",
                point_keys=("temperatureC",),
            )
            CompoundIngest._append_property(
                experimental,
                formula,
                "density",
                {
                    "source": "laliberte-cooper-2004",
                    "confidence": "measured",
                    "basis": doc.get("basis"),
                    "units": doc.get("units"),
                    "pages": doc.get("pages"),
                    "groups": groups,
                },
            )

    @staticmethod
    def _laliberte_2009_rows(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        if not folder.is_dir():
            return
        property_value_keys = {
            "density": "densityKgM3",
            "viscosity": "viscosityMilliPas",
            "heatCapacity": "heatCapacityKjKgK",
        }
        for path in sorted(folder.glob("*.json")):
            if path.name in {"water.json", "references.json"}:
                continue
            doc = JsonIo.load(path)
            formula = CompoundIngest._laliberte_formula(doc, path.stem)
            properties = doc.get("properties") or {}
            if not isinstance(properties, dict):
                continue
            for property_id, block in properties.items():
                if not isinstance(block, dict):
                    continue
                rows = block.get("rows")
                if not rows:
                    continue
                value_key = property_value_keys.get(property_id)
                if value_key is None:
                    # Keep unknown property columns as-is on the point.
                    value_key = property_id
                groups = CompoundIngest._rows_to_concentration_groups(
                    rows,
                    concentration_keys=("massFraction", "molality"),
                    property_key=value_key,
                    property_id=property_id,
                    point_keys=("temperatureC",),
                )
                CompoundIngest._append_property(
                    experimental,
                    formula,
                    property_id,
                    {
                        "source": "laliberte-2009",
                        "confidence": doc.get("confidence", "measured"),
                        "basis": doc.get("basis"),
                        "units": block.get("units"),
                        "groups": groups,
                    },
                )

    @staticmethod
    def _rows_to_concentration_groups(
        rows: list[dict[str, Any]],
        *,
        concentration_keys: tuple[str, ...],
        property_key: str,
        property_id: str,
        point_keys: tuple[str, ...],
    ) -> list[dict[str, Any]]:
        """Group flat measurement rows by concentration."""
        buckets: dict[tuple[Any, ...], dict[str, Any]] = {}
        order: list[tuple[Any, ...]] = []
        for row in rows:
            if property_key not in row and property_id not in row:
                continue
            conc_key = tuple(row.get(key) for key in concentration_keys)
            if conc_key not in buckets:
                group = {
                    key: row[key]
                    for key in concentration_keys
                    if key in row and row[key] is not None
                }
                group["points"] = []
                buckets[conc_key] = group
                order.append(conc_key)
            point: dict[str, Any] = {}
            for key in point_keys:
                if key in row and row[key] is not None:
                    point[key] = row[key]
            if property_key in row:
                point[property_id] = row[property_key]
            elif property_id in row:
                point[property_id] = row[property_id]
            buckets[conc_key]["points"].append(point)
        return [buckets[key] for key in order]

    @staticmethod
    def _laliberte_formula(doc: dict[str, Any], stem: str) -> str:
        if doc.get("solute"):
            return str(doc["solute"])
        solutes = doc.get("solutes")
        if isinstance(solutes, list) and solutes:
            parts = [str(row.get("formula") or "") for row in solutes]
            if all(parts):
                return "-".join(parts)
        return stem

    @staticmethod
    def _magomedov_measurements(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        src = folder / "measurements.json"
        if not src.is_file():
            return
        doc = JsonIo.load(src)
        for table in doc.get("tables") or []:
            for mixture in table.get("mixtures") or []:
                components = mixture.get("components") or []
                if not components:
                    continue
                formulas = [str(row.get("formula") or "") for row in components]
                if not all(formulas):
                    continue
                compound_id = "-".join(formulas)
                # Mixture composition is the concentration key for the group.
                group = {
                    "components": copy.deepcopy(components),
                    "points": mixture.get("points"),
                }
                CompoundIngest._append_property(
                    experimental,
                    compound_id,
                    "thermalConductivity",
                    {
                        "source": "magomedov-1998",
                        "confidence": doc.get("confidence", "measured"),
                        "basis": doc.get("basis"),
                        "units": doc.get("units"),
                        "tableId": table.get("id"),
                        "pages": table.get("pages"),
                        "pressuresMPa": table.get("pressuresMPa"),
                        "nearSaturation": table.get("nearSaturation"),
                        "groups": [group],
                    },
                )

    @staticmethod
    def _water_salt_solutions(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        if not folder.is_dir():
            return
        property_ids = ("density", "freezingPointDepression", "viscosity")
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            formula = str(doc.get("quenchant") or doc.get("solute") or path.stem)
            rows = doc.get("rows") or []
            units = doc.get("units") or {}
            for property_id in property_ids:
                groups = []
                for row in rows:
                    if property_id not in row or row[property_id] is None:
                        continue
                    groups.append(
                        {
                            "concentration": row.get("concentration"),
                            "points": [{property_id: row[property_id]}],
                        }
                    )
                if not groups:
                    continue
                CompoundIngest._append_property(
                    experimental,
                    formula,
                    property_id,
                    {
                        "source": "water-salt-solutions",
                        "confidence": doc.get("confidence", "measured"),
                        "basis": doc.get("basis"),
                        "units": {
                            key: value
                            for key, value in units.items()
                            if key == property_id
                        },
                        "groups": groups,
                    },
                )

    @staticmethod
    def _phase_equilibrium(
        folder: Path,
        experimental: dict[str, dict[str, list[dict[str, Any]]]],
    ) -> None:
        if not folder.is_dir():
            return
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            formula = str(doc.get("solute") or path.stem)
            groups = []
            for point in doc.get("series") or []:
                group: dict[str, Any] = {}
                if "concentration" in point:
                    group["concentration"] = point["concentration"]
                group["points"] = [
                    {
                        key: value
                        for key, value in point.items()
                        if key != "concentration"
                    }
                ]
                groups.append(group)
            CompoundIngest._append_property(
                experimental,
                formula,
                "phaseEquilibrium",
                {
                    "source": "solution-phase-equilibrium",
                    "confidence": doc.get("confidence", "measured"),
                    "basis": {
                        "ref": doc.get("ref"),
                        "page": doc.get("page"),
                    },
                    "branch": doc.get("branch"),
                    "model": doc.get("model"),
                    "validRange": doc.get("validRange"),
                    "groups": groups,
                },
            )
