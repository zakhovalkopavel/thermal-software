"""Fold solution/ coefficient sources into models/<property>/<model>.json.

Also returns per-compound approximation payloads (coefficients grouped by
property and concentration) for compound files.

Refs:
  [92] Conde2014
  [97] Zemaitis1986
"""

from __future__ import annotations

import copy
from pathlib import Path
from typing import Any

from solution_data.formula_filter import FormulaFilter
from solution_data.json_io import JsonIo
from solution_data.property_names import PropertyNames

# formula -> property -> list of model blocks with groups
ApproxIndex = dict[str, dict[str, list[dict[str, Any]]]]


class ModelIngest:
    """Build model coefficient files and per-compound approximation data."""

    ASEYEV_METHOD_FILES = {
        "density-coefficients.json": "density",
        "viscosity-coefficients.json": "viscosity",
        "heat-capacity-coefficients.json": "heatCapacity",
        "thermal-conductivity-coefficients.json": "thermalConductivity",
        "vapor-pressure-coefficients.json": "vaporPressure",
        "electrical-conductivity-coefficients.json": "electricalConductivity",
        "activity-coefficients.json": "activity",
        "surface-tension-coefficients.json": "surfaceTension",
    }

    @staticmethod
    def run(solution_dir: Path, models_dir: Path) -> ApproxIndex:
        """Write model files; return solute → property → approximation blocks."""
        models_dir.mkdir(parents=True, exist_ok=True)
        approximations: ApproxIndex = {}
        written: list[tuple[str, str]] = []

        written.extend(
            ModelIngest._aseyev_methods(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._matubayasi_coefficients(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._lilu2001(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._wang2012(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._magomedov1998(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._mohamad2022(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._laliberte_cooper_2004(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._laliberte_2009(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._conde2014(solution_dir, models_dir, approximations)
        )
        written.extend(
            ModelIngest._zemaitis1986(solution_dir, models_dir, approximations)
        )

        ModelIngest._written = written  # type: ignore[attr-defined]
        return approximations

    @staticmethod
    def written_models() -> list[tuple[str, str]]:
        return getattr(ModelIngest, "_written", [])

    @staticmethod
    def _add_approx(
        approximations: ApproxIndex,
        formula: str,
        property_id: str,
        model: str,
        *,
        groups: list[dict[str, Any]],
        basis: dict[str, Any] | None = None,
        equations: list[Any] | None = None,
        units: dict[str, Any] | None = None,
        confidence: str = "fitted",
        extra: dict[str, Any] | None = None,
    ) -> None:
        if not FormulaFilter.is_solute(formula) or not groups:
            return
        property_kebab = PropertyNames.to_kebab(property_id)
        block: dict[str, Any] = {
            "model": model,
            "path": f"models/{property_kebab}/{model}.json",
            "confidence": confidence,
            "groups": groups,
        }
        if basis is not None:
            block["basis"] = basis
        if equations is not None:
            block["equations"] = equations
        if units is not None:
            block["units"] = units
        if extra:
            block.update(extra)
        approximations.setdefault(formula, {}).setdefault(property_id, []).append(block)

    @staticmethod
    def _drop_junk_table_formulas(doc: dict[str, Any]) -> dict[str, Any]:
        """Remove OCR caption rows (e.g. ``(Continued)``) from coefficient tables."""
        payload = copy.deepcopy(doc)
        for table in payload.get("tables") or []:
            groups = table.get("groups")
            if not isinstance(groups, list):
                continue
            table["groups"] = [
                group
                for group in groups
                if FormulaFilter.is_solute(group.get("formula"))
            ]
        return payload

    @staticmethod
    def _write_model(
        models_dir: Path,
        property_id: str,
        model: str,
        payload: dict[str, Any],
    ) -> tuple[str, str]:
        property_kebab = PropertyNames.to_kebab(property_id)
        path = models_dir / property_kebab / f"{model}.json"
        JsonIo.dump(path, payload)
        return property_kebab, model

    @staticmethod
    def _strip_formula(group: dict[str, Any]) -> dict[str, Any]:
        row = {key: value for key, value in group.items() if key != "formula"}
        return row

    @staticmethod
    def _groups_by_formula(doc: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
        by_formula: dict[str, list[dict[str, Any]]] = {}
        for table in doc.get("tables") or []:
            for group in table.get("groups") or []:
                formula = group.get("formula")
                if not formula:
                    continue
                by_formula.setdefault(str(formula), []).append(
                    ModelIngest._strip_formula(group)
                )
        return by_formula

    @staticmethod
    def _aseyev_methods(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        written: list[tuple[str, str]] = []
        folder = solution_dir / "aseyev-methods"
        if not folder.is_dir():
            return written
        model = "aseyev-methods"
        for filename, property_id in ModelIngest.ASEYEV_METHOD_FILES.items():
            src = folder / filename
            if not src.is_file():
                continue
            doc = JsonIo.load(src)
            payload = ModelIngest._drop_junk_table_formulas(doc)
            payload["format"] = {"id": "solution-data-model", "version": 1}
            payload["model"] = model
            written.append(
                ModelIngest._write_model(models_dir, property_id, model, payload)
            )
            for formula, groups in ModelIngest._groups_by_formula(payload).items():
                ModelIngest._add_approx(
                    approximations,
                    formula,
                    property_id,
                    model,
                    groups=groups,
                    basis=doc.get("basis"),
                    equations=doc.get("equations"),
                )
        return written

    @staticmethod
    def _matubayasi_coefficients(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        src = solution_dir / "matubayasi2013" / "coefficients.json"
        if not src.is_file():
            return []
        doc = JsonIo.load(src)
        property_id = "surfaceTension"
        model = "matubayasi-2013"
        payload = ModelIngest._drop_junk_table_formulas(doc)
        payload["format"] = {"id": "solution-data-model", "version": 1}
        payload["model"] = model
        written = [ModelIngest._write_model(models_dir, property_id, model, payload)]
        for formula, groups in ModelIngest._groups_by_formula(payload).items():
            ModelIngest._add_approx(
                approximations,
                formula,
                property_id,
                model,
                groups=groups,
                basis=doc.get("basis"),
                equations=doc.get("equations"),
            )
        return written

    @staticmethod
    def _lilu2001(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        src = solution_dir / "lilu2001" / "coefficients.json"
        if not src.is_file():
            return []
        doc = JsonIo.load(src)
        property_id = "surfaceTension"
        model = "lilu-2001"
        payload = copy.deepcopy(doc)
        payload["format"] = {"id": "solution-data-model", "version": 1}
        payload["model"] = model
        written = [ModelIngest._write_model(models_dir, property_id, model, payload)]
        for salt in doc.get("salts") or []:
            formula = salt.get("formula")
            if not formula:
                continue
            group = {key: value for key, value in salt.items() if key != "formula"}
            ModelIngest._add_approx(
                approximations,
                str(formula),
                property_id,
                model,
                groups=[group],
                basis=doc.get("basis"),
                equations=doc.get("equations"),
                units=doc.get("units"),
            )
        return written

    @staticmethod
    def _wang2012(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        src = solution_dir / "wang2012" / "thermal-conductivity.json"
        if not src.is_file():
            return []
        doc = JsonIo.load(src)
        property_id = "thermalConductivity"
        model = "wang-anderko-2012"
        payload = copy.deepcopy(doc)
        payload["format"] = {"id": "solution-data-model", "version": 1}
        payload["model"] = model
        # Ion-pair model: no salt-compound approximations.
        return [ModelIngest._write_model(models_dir, property_id, model, payload)]

    @staticmethod
    def _magomedov1998(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        src = solution_dir / "magomedov1998" / "coefficients.json"
        if not src.is_file():
            return []
        doc = JsonIo.load(src)
        property_id = "thermalConductivity"
        model = "magomedov-1998"
        payload = copy.deepcopy(doc)
        payload["format"] = {"id": "solution-data-model", "version": 1}
        payload["model"] = model
        written = [ModelIngest._write_model(models_dir, property_id, model, payload)]
        for salt in doc.get("salts") or []:
            formula = salt.get("formula")
            if not formula:
                continue
            group = {key: value for key, value in salt.items() if key != "formula"}
            ModelIngest._add_approx(
                approximations,
                str(formula),
                property_id,
                model,
                groups=[group],
                basis=doc.get("basis"),
                equations=doc.get("equations"),
                units=doc.get("units"),
                extra={"constants": doc.get("constants")},
            )
        return written

    @staticmethod
    def _mohamad2022(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        src = solution_dir / "mohamad2022" / "conductivity-viscosity.json"
        if not src.is_file():
            return []
        doc = JsonIo.load(src)
        model = "mohamad-2022"
        written: list[tuple[str, str]] = []
        for property_id in ("thermalConductivity", "viscosity"):
            payload = copy.deepcopy(doc)
            payload["format"] = {"id": "solution-data-model", "version": 1}
            payload["model"] = model
            payload["properties"] = [property_id]
            written.append(
                ModelIngest._write_model(models_dir, property_id, model, payload)
            )
        for system in doc.get("systems") or []:
            formula = system.get("formula")
            if not formula:
                continue
            group = {key: value for key, value in system.items() if key != "formula"}
            for property_id in ("thermalConductivity", "viscosity"):
                ModelIngest._add_approx(
                    approximations,
                    str(formula),
                    property_id,
                    model,
                    groups=[group],
                    basis=doc.get("basis"),
                    equations=doc.get("equations"),
                    units=doc.get("units"),
                    extra={"constants": doc.get("constants")},
                )
        return written

    @staticmethod
    def _laliberte_cooper_2004(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        folder = solution_dir / "density"
        if not folder.is_dir():
            return []
        property_id = "density"
        model = "laliberte-cooper-2004"
        solutes: dict[str, Any] = {}
        basis = None
        equations: list[Any] = []
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            solutes[formula] = {
                "coefficients": doc.get("coefficients"),
                "equation": doc.get("equation"),
                "validRange": doc.get("validRange"),
                "statistics": doc.get("statistics"),
                "units": doc.get("units"),
                "basis": doc.get("basis"),
                "pages": doc.get("pages"),
                "references": doc.get("references"),
            }
            group: dict[str, Any] = {
                "coefficients": doc.get("coefficients"),
            }
            if doc.get("validRange"):
                group["validRange"] = doc["validRange"]
            if doc.get("equation"):
                group["equation"] = doc["equation"]
            if doc.get("statistics"):
                group["statistics"] = doc["statistics"]
            ModelIngest._add_approx(
                approximations,
                formula,
                property_id,
                model,
                groups=[group],
                basis=doc.get("basis"),
                units=doc.get("units"),
            )
            if basis is None:
                basis = doc.get("basis")
            if doc.get("equation") and not equations:
                equations = [{"id": "apparent-volume", "expression": doc["equation"]}]
        payload = {
            "format": {"id": "solution-data-model", "version": 1},
            "id": model,
            "model": model,
            "content": "coefficients",
            "properties": [property_id],
            "confidence": "fitted",
            "basis": basis,
            "equations": equations,
            "solutes": solutes,
        }
        return [ModelIngest._write_model(models_dir, property_id, model, payload)]

    @staticmethod
    def _laliberte_2009(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        folder = solution_dir / "laliberte2009"
        if not folder.is_dir():
            return []
        model = "laliberte-2009"
        by_property: dict[str, dict[str, Any]] = {}
        basis = None
        for path in sorted(folder.glob("*.json")):
            if path.name in {"water.json", "references.json"}:
                continue
            doc = JsonIo.load(path)
            if basis is None:
                basis = doc.get("basis")
            formula = ModelIngest._laliberte_formula(doc, path.stem)
            properties = doc.get("properties") or {}
            if not isinstance(properties, dict):
                continue
            for property_id, block in properties.items():
                if not isinstance(block, dict) or "coefficients" not in block:
                    continue
                bucket = by_property.setdefault(property_id, {})
                bucket[formula] = {
                    "coefficients": block.get("coefficients"),
                    "equation": block.get("equation"),
                    "validRange": block.get("validRange"),
                    "statistics": block.get("statistics"),
                    "units": block.get("units"),
                    "title": block.get("title"),
                    "notes": block.get("notes"),
                }
                group: dict[str, Any] = {
                    "coefficients": block.get("coefficients"),
                }
                if block.get("validRange"):
                    group["validRange"] = block["validRange"]
                if block.get("equation"):
                    group["equation"] = block["equation"]
                if block.get("statistics"):
                    group["statistics"] = block["statistics"]
                ModelIngest._add_approx(
                    approximations,
                    formula,
                    property_id,
                    model,
                    groups=[group],
                    basis=doc.get("basis"),
                    units=block.get("units"),
                )
        written: list[tuple[str, str]] = []
        for property_id, solutes in sorted(by_property.items()):
            payload = {
                "format": {"id": "solution-data-model", "version": 1},
                "id": f"{model}-{PropertyNames.to_kebab(property_id)}",
                "model": model,
                "content": "coefficients",
                "properties": [property_id],
                "confidence": "fitted",
                "basis": basis,
                "solutes": solutes,
            }
            written.append(
                ModelIngest._write_model(models_dir, property_id, model, payload)
            )
        # Pure-water auxiliaries merge into compound-data H2O (not models/_aux).
        # Workbook bibliography stays in solution/laliberte2009/references.json.
        return written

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
    def _conde2014(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        folder = solution_dir / "conde2014"
        if not folder.is_dir():
            return []
        model = "conde-2014"
        by_property: dict[str, dict[str, list[Any]]] = {}
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            for correlation in doc.get("correlations") or []:
                property_id = correlation.get("property")
                if not property_id:
                    continue
                by_property.setdefault(property_id, {}).setdefault(formula, []).append(
                    correlation
                )
                group = {
                    key: value
                    for key, value in correlation.items()
                    if key not in {"format", "id", "solute", "property"}
                }
                if correlation.get("validRange"):
                    # Concentration bounds sit on the group for property/concentration layout.
                    valid = correlation["validRange"]
                    if "concentrationMin" in valid:
                        group["concentrationFrom"] = valid["concentrationMin"]
                    if "concentrationMax" in valid:
                        group["concentrationTo"] = valid["concentrationMax"]
                ModelIngest._add_approx(
                    approximations,
                    formula,
                    str(property_id),
                    model,
                    groups=[group],
                    basis=correlation.get("basis") or {"ref": "Conde2014"},
                    units=correlation.get("units"),
                )
        written: list[tuple[str, str]] = []
        for property_id, solutes in sorted(by_property.items()):
            payload = {
                "format": {"id": "solution-data-model", "version": 1},
                "id": f"{model}-{PropertyNames.to_kebab(property_id)}",
                "model": model,
                "content": "coefficients",
                "properties": [property_id],
                "confidence": "fitted",
                "basis": {"ref": "Conde2014"},
                "solutes": {
                    formula: {"correlations": rows}
                    for formula, rows in sorted(solutes.items())
                },
            }
            written.append(
                ModelIngest._write_model(models_dir, property_id, model, payload)
            )
        return written

    @staticmethod
    def _zemaitis1986(
        solution_dir: Path,
        models_dir: Path,
        approximations: ApproxIndex,
    ) -> list[tuple[str, str]]:
        folder = solution_dir / "zemaitis1986"
        if not folder.is_dir():
            return []
        model = "zemaitis-1986"
        by_property: dict[str, dict[str, list[Any]]] = {}
        for path in sorted(folder.glob("*.json")):
            doc = JsonIo.load(path)
            formula = str(doc.get("solute") or doc.get("id") or path.stem)
            for correlation in doc.get("correlations") or []:
                property_id = correlation.get("property")
                if not property_id:
                    continue
                by_property.setdefault(property_id, {}).setdefault(formula, []).append(
                    correlation
                )
                group = {
                    key: value
                    for key, value in correlation.items()
                    if key not in {"format", "id", "solute", "property"}
                }
                ModelIngest._add_approx(
                    approximations,
                    formula,
                    str(property_id),
                    model,
                    groups=[group],
                    basis=correlation.get("basis") or {"ref": "Zemaitis1986"},
                    units=correlation.get("units"),
                )
        written: list[tuple[str, str]] = []
        for property_id, solutes in sorted(by_property.items()):
            payload = {
                "format": {"id": "solution-data-model", "version": 1},
                "id": f"{model}-{PropertyNames.to_kebab(property_id)}",
                "model": model,
                "content": "coefficients",
                "properties": [property_id],
                "confidence": "fitted",
                "basis": {"ref": "Zemaitis1986"},
                "solutes": {
                    formula: {"correlations": rows}
                    for formula, rows in sorted(solutes.items())
                },
            }
            written.append(
                ModelIngest._write_model(models_dir, property_id, model, payload)
            )
        return written
