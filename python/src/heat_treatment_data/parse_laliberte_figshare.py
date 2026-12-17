"""Read the Laliberté 2009 aqueous-solution workbooks.

Each solute workbook holds the measured rows and the published fit. Calculated
columns that only repeat the fit (calc, residual, residual square, pure-water
columns, and guess columns) are left out. The footer under "Inconsistent data
not used" is kept; those rows are not in the main table.

Refs:
  [98] Laliberte2009
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

from references import RefKey

KIND = "laliberte-aqueous-dataset"
WATER_KIND = "laliberte-water-properties"
BIBLIOGRAPHY_KIND = "laliberte-reference-list"

_DENSITY_EQUATION = (
    "Apparent density ρ_app = (c0*w + c1) / (w + c2 + c3*t) "
    "* exp(1e-6*(t + c4)^2), t in °C, w the solute mass fraction. "
    "For more than one solute, w is the total solute mass fraction "
    "1 - w_water. Solution density ρ = 1 / (w_water/ρ_water + Σ w_i/ρ_app,i)."
)
_VISCOSITY_EQUATION = (
    "Apparent viscosity η_app = exp((v1*w^v2 + v3) / (v4*t + 1)) "
    "/ (v5*w^v6 + 1), in mPa·s. For more than one solute, w is the total "
    "solute mass fraction. Solution viscosity η = η_water^w_water * Π η_app,i^w_i."
)
_HEAT_CAPACITY_EQUATION = (
    "Apparent heat capacity cp_app = a1*exp(a2*t + a3*exp(0.01*t) + a4*w) "
    "+ a5*w^a6, in kJ/kg/K. For more than one solute, w is the total solute "
    "mass fraction. Solution heat capacity cp = cp_water*w_water + Σ cp_app,i*w_i."
)

_PROPERTY_BY_SHEET = {
    "density": "density",
    "viscosity": "viscosity",
    "cp": "heatCapacity",
}
_EQUATION = {
    "density": _DENSITY_EQUATION,
    "viscosity": _VISCOSITY_EQUATION,
    "heatCapacity": _HEAT_CAPACITY_EQUATION,
}
_COEFFICIENTS = {
    "density": ("c0", "c1", "c2", "c3", "c4"),
    "viscosity": ("v1", "v2", "v3", "v4", "v5", "v6"),
    "heatCapacity": ("a1", "a2", "a3", "a4", "a5", "a6"),
}
_PRIMARY = {
    "density": "densityKgM3",
    "viscosity": "viscosityMilliPas",
    "heatCapacity": "heatCapacityKjKgK",
}
_RANGE_LABELS = {
    "min t": "temperatureMinC",
    "max t": "temperatureMaxC",
    "min w": "massFractionMin",
    "max w": "massFractionMax",
}
_STAT_LABELS = {
    "average exp density": "averageExperimentalDensityKgM3",
    "avg dens res": "averageDensityResidualKgM3",
    "std dens res": "stdDensityResidualKgM3",
    "avg app dens res": "averageApparentDensityResidualKgM3",
    "std app dens res": "stdApparentDensityResidualKgM3",
    "avg app vol res *10^3": "averageApparentVolumeResidualTimes1e3",
    "std app vol res *10^3": "stdApparentVolumeResidualTimes1e3",
    "average density residual kg/m3": "averageDensityResidualKgM3",
    "average density": "averageExperimentalDensityKgM3",
    "average exp viscosity": "averageExperimentalViscosityMilliPas",
    "average exp viscosity / cp": "averageExperimentalViscosityMilliPas",
    "average exp viscosiy": "averageExperimentalViscosityMilliPas",
    "average viscosity / cp": "averageExperimentalViscosityMilliPas",
    "avg visc res": "averageViscosityResidualMilliPas",
    "std visc res": "stdViscosityResidualMilliPas",
    "average viscosity residual / cp": "averageViscosityResidualMilliPas",
    "average exp cp": "averageExperimentalHeatCapacityKjKgK",
    "avg cp res": "averageHeatCapacityResidualKjKgK",
    "std cp res": "stdHeatCapacityResidualKjKgK",
    "average heat capacity / kj/kg/c": "averageExperimentalHeatCapacityKjKgK",
    "average heat capacity residual / kj/kg/c": "averageHeatCapacityResidualKjKgK",
    "no of points in corr": "correlationPointCount",
    "no of inconsistent points": "inconsistentPointCount",
    "sum std^2*(n-1)": "sumVarianceTimesNMinus1",
    "average exp residual": "averageExperimentalResidual",
}
_UNITS = {
    "temperatureC": "°C",
    "massFraction": "1",
    "massFraction1": "1",
    "massFraction2": "1",
    "massFraction3": "1",
    "massFraction4": "1",
    "massFractionWater": "1",
    "molality": "mol/kg",
    "molality1": "mol/kg",
    "molality2": "mol/kg",
    "molality3": "mol/kg",
    "molality4": "mol/kg",
    "molarity": "mol/L",
    "molarity1": "mol/L",
    "molarity2": "mol/L",
    "molarity3": "mol/L",
    "molarity4": "mol/L",
    "densityKgM3": "kg/m3",
    "apparentDensityExpKgM3": "kg/m3",
    "apparentVolumeExpM3Kg": "m3/kg",
    "deltaDensityKgM3": "kg/m3",
    "relativeDensity": "1",
    "apparentMolalVolumeCm3Mol": "cm3/mol",
    "pressureMpa": "MPa",
    "viscosityMilliPas": "mPa.s",
    "apparentViscosityExpMilliPas": "mPa.s",
    "relativeViscosity": "1",
    "heatCapacityKjKgK": "kJ/kg/K",
    "soluteHeatCapacityExpKjKgK": "kJ/kg/K",
    "soluteHeatCapacityExpKjKmolK": "kJ/kmol/K",
    "normality": "eq/L",
    "moleFraction": "1",
}
_ROW_ORDER = (
    "usedInFit",
    "temperatureC",
    "massFraction",
    "massFraction1",
    "massFraction2",
    "massFraction3",
    "massFraction4",
    "massFractionWater",
    "molality",
    "molality1",
    "molality2",
    "molality3",
    "molality4",
    "molarity",
    "molarity1",
    "molarity2",
    "molarity3",
    "molarity4",
    "densityKgM3",
    "viscosityMilliPas",
    "heatCapacityKjKgK",
    "ref",
    "pressureMpa",
    "apparentDensityExpKgM3",
    "apparentVolumeExpM3Kg",
    "apparentViscosityExpMilliPas",
    "soluteHeatCapacityExpKjKgK",
    "soluteHeatCapacityExpKjKmolK",
    "relativeViscosity",
    "relativeDensity",
    "deltaDensityKgM3",
    "apparentMolalVolumeCm3Mol",
    "moleFraction",
    "normality",
    "inconsistent",
    "inconsistentDensity",
    "inconsistentApparentDensity",
    "inconsistentApparentVolume",
    "inconsistentNote",
)
_SOLUTE_COLUMN = re.compile(
    r"^(molality|molarity|mass frac) (?:solute |electr\.? )(\d)$"
)
_CHECK = re.compile(
    r"calculated (density|viscosity|cp|heat capacity).*w=([0-9.]+).*t=([0-9.]+)",
    re.IGNORECASE,
)
_COEFF_LABEL = re.compile(r"^[cva]\d$")
_TITLE_PREFIXES = (
    "Density of aqueous solutions of ",
    "Density of an aqueous solution of ",
    "Viscosity of an aqueous solution of ",
    "Viscosity of aqueous solutions of ",
    "Heat capacity of an aqueous solution of ",
    "Heat capacity of a solution of ",
    "Heat capacity of aqueous solutions of ",
)

# Workbook functions DensityWater and ViscosityWater (not stored in a cell).
_WATER_DENSITY = {
    "b5": -2.8054253e-10,
    "b4": 1.0556302e-7,
    "b3": -4.6170461e-5,
    "b2": -7.9870401e-3,
    "b1": 16.945176,
    "b0": 999.83952,
    "d1": 0.01687985,
}
_WATER_VISCOSITY = {
    "n0": 245.9996,
    "n2": 0.055943,
    "n1": 5.284245,
    "n3": 137.3664,
}


def _norm_header(header: str) -> str:
    text = header.replace("\n", " ").replace("µ", "u").replace("μ", "u")
    text = text.replace("³", "3").replace("²", "2").replace("°", "")
    text = text.lower()
    text = re.sub(r"\s*-\s*", "-", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _drop_header(header: str) -> bool:
    if not header:
        return True
    if "calc" in header or "residual" in header or "guess" in header:
        return True
    if header.startswith("square"):
        return True
    if " of water" in header or "water at" in header or header.startswith("cp of water"):
        return True
    if header.startswith("viscosity of water") or header.startswith("density of water"):
        return True
    return False


def _field_for_header(header: str) -> str | None:
    """Map one printed header to a stored field. None drops the column."""
    if _drop_header(header):
        return None
    numbered = _SOLUTE_COLUMN.match(header)
    if numbered:
        kind, index = numbered.group(1), numbered.group(2)
        prefix = {"molality": "molality", "molarity": "molarity", "mass frac": "massFraction"}
        return f"{prefix[kind]}{index}"
    exact = {
        "molality": "molality",
        "molarity": "molarity",
        "t / c": "temperatureC",
        "t c": "temperatureC",
        "mass frac": "massFraction",
        "mass frac h2o": "massFractionWater",
        "ref": "ref",
        "reference": "ref",
        "density exp / kg/m3": "densityKgM3",
        "density exp kg/m3": "densityKgM3",
        "solution density exp / kg/m3": "densityKgM3",
        "app dens exp / kg/m3": "apparentDensityExpKgM3",
        "app vol exp / m3/kg": "apparentVolumeExpM3Kg",
        "viscosity exp / 10^3 pa*s": "viscosityMilliPas",
        "solution exp viscosity / mpa*s": "viscosityMilliPas",
        "app u exp / 10^3 pa*s": "apparentViscosityExpMilliPas",
        "solute exp viscosity / mpa*s": "apparentViscosityExpMilliPas",
        "relative viscosity": "relativeViscosity",
        "heat capacity cp / kj/kg/c": "heatCapacityKjKgK",
        "solution exp heat capacity cp / kj/kg/c": "heatCapacityKjKgK",
        "heat capacity exp / kj/kg/c": "heatCapacityKjKgK",
        "solute exp heat capacity cp / kj/kg/c": "soluteHeatCapacityExpKjKgK",
        "solute exp heat capacity (mole basis) / kj/kgmole/c": "soluteHeatCapacityExpKjKmolK",
        "inconsistent based on density": "inconsistentDensity",
        "inconsistent based on apparent density": "inconsistentApparentDensity",
        "inconsistent based on apparent volume": "inconsistentApparentVolume",
        "inconsis-tent": "inconsistent",
        "inconsistent": "inconsistent",
        "p / mpa": "pressureMpa",
        "relative density": "relativeDensity",
        "normality": "normality",
        "mole fraction": "moleFraction",
    }
    if header in exact:
        return exact[header]
    if header.startswith("delta density"):
        return "deltaDensityKgM3"
    if header.startswith(("app molal volume", "apparent molal volume", "apparent molar volume", "molal volume")):
        return "apparentMolalVolumeCm3Mol"
    return f"printed:{header}"


def _cell(sheet: Any, row: int, column: int) -> Any:
    if column >= sheet.ncols or row >= sheet.nrows:
        return None
    cell_type = getattr(sheet, "cell_type", None)
    if cell_type is not None and cell_type(row, column) == 5:
        return None
    value = sheet.cell_value(row, column)
    if value == "":
        return None
    return value


def _label(value: Any) -> str:
    if not isinstance(value, str):
        return ""
    return re.sub(r"\s+", " ", value.replace("\n", " ")).strip()


def _number(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        if isinstance(value, float) and not math.isfinite(value):
            return None
        return float(value)
    return None


def _ref_number(value: Any) -> str | None:
    number = _number(value)
    if number is None:
        if isinstance(value, str) and value.strip():
            return value.strip()
        return None
    if number.is_integer():
        return str(int(number))
    return str(number)


def _coeff_key(label: str) -> str | None:
    token = label.strip().lower().replace("_", "")
    if _COEFF_LABEL.match(token) and token[0] in "cva":
        if token[0] == "c" and token[1] in "01234":
            return token
        if token[0] == "v" and token[1] in "123456":
            return token
        if token[0] == "a" and token[1] in "123456":
            return token
    return None


def _is_fit_label(label: str) -> bool:
    folded = label.lower()
    if folded.startswith("curve fit") or folded.startswith("inconsistent"):
        return True
    if _coeff_key(label) or folded in _RANGE_LABELS or folded in _STAT_LABELS:
        return True
    return folded.startswith(("average ", "avg ", "std ", "no of ", "sum std", "min ", "max "))


def _flag(value: Any) -> bool | None:
    if not isinstance(value, str):
        return None
    if "!" in value:
        return True
    return None


def _sum_chi_square(sheet: Any) -> float | None:
    """The fit block prints this sum in the cell to the left of its label."""
    labels = {"sum chi sqr", "sum of sqr", "sum chi square"}
    for row in range(sheet.nrows):
        for column in range(sheet.ncols):
            text = _norm_header(_label(_cell(sheet, row, column) or ""))
            if text not in labels or column == 0:
                continue
            number = _number(_cell(sheet, row, column - 1))
            if number is not None:
                return number
    return None


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("\n", " ")).strip()


def _dump(path: Path, payload: dict[str, Any]) -> None:
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


class LaliberteFigshareDataset:
    """One aqueous-solution record per workbook, plus water and the bibliography."""

    @staticmethod
    def from_directory(source: Path) -> dict[str, Any]:
        if not source.is_dir():
            raise FileNotFoundError(source)
        import xlrd

        bibliography = LaliberteFigshareDataset._bibliography(source / "_ReferencesMaster.xls", xlrd)
        parameter_sheet = LaliberteFigshareDataset._parameter_sheet(
            source / "_PropertiesAqueousSolution.xls", xlrd
        )
        records: list[dict[str, Any]] = []
        warnings: list[str] = []
        paths = sorted(source.glob("*.xls")) + sorted(source.glob("*.XLS"))
        for path in paths:
            if path.name.startswith("_"):
                continue
            book = xlrd.open_workbook(path)
            record = LaliberteFigshareDataset.from_book(
                book,
                stem=path.stem,
                bibliography=bibliography,
                parameters=parameter_sheet.get(path.stem),
            )
            warnings.extend(record.pop("warnings"))
            records.append(record)
        records.sort(key=lambda record: record["id"])
        return {
            "ref": RefKey.Laliberte2009.value,
            "records": records,
            "bibliography": bibliography,
            "water": parameter_sheet["water"],
            "warnings": warnings,
        }

    @staticmethod
    def from_book(
        book: Any,
        *,
        stem: str,
        bibliography: list[dict[str, str]] | None = None,
        parameters: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        sheets = {sheet.name.lower(): sheet for sheet in book.sheets()}
        warnings: list[str] = []
        identity = LaliberteFigshareDataset._identity(sheets.get("hf"), stem)
        properties: dict[str, Any] = {}
        cited: dict[str, str] = {}
        for sheet_name, property_name in _PROPERTY_BY_SHEET.items():
            sheet = sheets.get(sheet_name)
            if sheet is None:
                continue
            parsed = LaliberteFigshareDataset._property(sheet, property_name, identity["soluteCount"])
            if parsed is None:
                continue
            for item in parsed.pop("references"):
                cited.setdefault(item["number"], item["text"])
            masses = parsed.pop("componentMolarMassGMol", None)
            if masses and identity.get("solutes"):
                for solute, mass in zip(identity["solutes"], masses):
                    solute["molarMassGMol"] = mass
            if "name" not in identity and parsed.get("title"):
                identity["name"] = LaliberteFigshareDataset.subject(parsed["title"])
            warnings.extend(f"{stem} {property_name}: {note}" for note in parsed.pop("warnings"))
            properties[property_name] = parsed
        for prop in properties.values():
            for row in prop["rows"]:
                number = row.get("ref")
                if isinstance(number, str):
                    cited.setdefault(number, "")
        if parameters and parameters.get("checks"):
            identity["checks"] = parameters["checks"]
        if parameters and parameters.get("molarMassGMol") is not None:
            sheet_mass = identity.get("molarMassGMol")
            parameter_mass = parameters["molarMassGMol"]
            if sheet_mass is None:
                identity["molarMassGMol"] = parameter_mass
            elif abs(sheet_mass - parameter_mass) > 1e-6:
                identity["parameterMolarMassGMol"] = parameter_mass
        by_number = {item["number"]: item for item in bibliography or []}
        references = []
        for number in sorted(cited, key=lambda item: int(item) if item.isdigit() else item):
            master = by_number.get(number)
            if master:
                references.append(master)
            elif cited[number]:
                references.append({"number": number, "text": cited[number]})
            else:
                references.append({"number": number})
        record: dict[str, Any] = {
            "format": {"id": KIND, "version": 1},
            "id": identity["id"],
            "basis": {"ref": RefKey.Laliberte2009.value},
            "confidence": "measured",
            "properties": properties,
            "references": references,
            "warnings": warnings,
        }
        for key in (
            "solute",
            "name",
            "molarMassGMol",
            "parameterMolarMassGMol",
            "solutes",
            "heatOfFormation",
            "checks",
        ):
            if key in identity:
                record[key] = identity[key]
        return record

    @staticmethod
    def _identity(sheet: Any, stem: str) -> dict[str, Any]:
        formulas = stem.split("-")
        identity: dict[str, Any] = {
            "id": stem,
            "soluteCount": len(formulas),
        }
        if len(formulas) == 1:
            identity["solute"] = stem
        else:
            identity["solutes"] = [{"formula": formula} for formula in formulas]
        if sheet is None:
            return identity
        rows = [
            [_cell(sheet, row, column) for column in range(sheet.ncols)]
            for row in range(sheet.nrows)
        ]
        for row in rows:
            label = _label(row[0]) if row else ""
            if label == "Component name" and isinstance(row[1], str):
                identity["name"] = row[1].strip()
            elif label == "Formula" and isinstance(row[1], str):
                identity["solute"] = row[1].strip()
            elif label == "MW":
                mass = _number(row[1]) if len(row) > 1 else None
                if mass is not None:
                    identity["molarMassGMol"] = mass
        formation = LaliberteFigshareDataset._formation(rows)
        if formation:
            identity["heatOfFormation"] = formation
        return identity

    @staticmethod
    def _formation(rows: list[list[Any]]) -> dict[str, Any]:
        sections: dict[str, Any] = {}
        phase: str | None = None
        current: str | None = None
        entries: list[dict[str, Any]] = []

        def close() -> None:
            nonlocal entries
            if current and entries:
                sections[current] = {"entries": entries}
                if current == "normal" and phase:
                    sections[current]["phase"] = phase
            entries = []

        for row in rows:
            label = _label(row[0]) if row else ""
            folded = label.lower()
            if "heat of formation" in folded:
                close()
                current = "aqueous" if "aqueous" in folded else "normal"
                phase = None
                continue
            if current is None or not label or label in {"kJ/kgmole", "kcal/kgmole"}:
                continue
            if label == "Phase" and isinstance(row[1], str):
                phase = row[1].strip()
                continue
            entry: dict[str, Any] = {"source": label}
            kj = _number(row[1]) if len(row) > 1 else None
            kcal = _number(row[2]) if len(row) > 2 else None
            if kj is not None:
                entry["kjPerKmol"] = kj
            elif isinstance(row[1], str) and row[1].strip():
                entry["note"] = row[1].strip()
            if kcal is not None:
                entry["kcalPerKmol"] = kcal
            if len(entry) > 1:
                entries.append(entry)
        close()
        return sections

    @staticmethod
    def _property(sheet: Any, property_name: str, solute_count: int) -> dict[str, Any] | None:
        header_row = None
        fields: list[str | None] = []
        for row in range(min(sheet.nrows, 80)):
            label = _norm_header(_label(_cell(sheet, row, 0) or ""))
            if label.startswith("molality"):
                header_row = row
                for column in range(sheet.ncols):
                    raw = _label(_cell(sheet, row, column) or "")
                    field = _field_for_header(_norm_header(raw)) if raw else None
                    if field is not None and field.startswith("printed:"):
                        field = f"printed:{raw}"
                    fields.append(field)
                break
        if header_row is None:
            return None
        title = _label(_cell(sheet, 0, 0) or "")
        references = LaliberteFigshareDataset._sheet_references(sheet, header_row)
        molar_masses = LaliberteFigshareDataset._molar_masses(sheet, header_row, solute_count)
        columns = [
            (index, field)
            for index, field in enumerate(fields)
            if field is not None
        ]
        main: list[dict[str, Any]] = []
        footer: list[dict[str, Any]] = []
        notes: list[str] = []
        coefficients: dict[str, float] = {}
        valid_range: dict[str, float] = {}
        statistics: dict[str, float] = {}
        equation = ""
        in_footer = False
        warnings: list[str] = []
        for row in range(header_row + 1, sheet.nrows):
            label = _label(_cell(sheet, row, 0) or "")
            if _is_fit_label(label):
                LaliberteFigshareDataset._read_fit_row(
                    sheet, row, label, coefficients, valid_range, statistics
                )
                if label.lower().startswith("curve fit"):
                    equation = _clean(label)
                if label.lower().startswith("inconsistent"):
                    in_footer = True
                continue
            mapped = LaliberteFigshareDataset._map_row(sheet, row, columns)
            if "temperatureC" not in mapped and _PRIMARY[property_name] not in mapped:
                if label:
                    notes.append(_clean(label))
                continue
            mapped["usedInFit"] = not in_footer and not LaliberteFigshareDataset._row_flagged(mapped)
            (footer if in_footer else main).append(mapped)
        seen = {LaliberteFigshareDataset._row_key(row, property_name) for row in main}
        rows = list(main)
        for row in footer:
            key = LaliberteFigshareDataset._row_key(row, property_name)
            if key in seen:
                continue
            seen.add(key)
            rows.append(row)
        present = {key for row in rows for key in row}
        units = {key: unit for key, unit in _UNITS.items() if key in present}
        parsed: dict[str, Any] = {
            "equation": equation or _EQUATION[property_name],
            "rows": [LaliberteFigshareDataset._order_row(row) for row in rows],
            "units": units,
            "references": references,
            "warnings": warnings,
        }
        wanted = _COEFFICIENTS[property_name]
        if any(key in coefficients for key in wanted):
            parsed["coefficients"] = {key: coefficients[key] for key in wanted if key in coefficients}
        if valid_range:
            parsed["validRange"] = valid_range
        chi_square = _sum_chi_square(sheet)
        if chi_square is not None:
            statistics["sumChiSquare"] = chi_square
        if statistics:
            parsed["statistics"] = statistics
        if title:
            parsed["title"] = title
        if notes:
            parsed["notes"] = notes
        if molar_masses:
            parsed["componentMolarMassGMol"] = molar_masses
        return parsed

    @staticmethod
    def _map_row(sheet: Any, row: int, columns: list[tuple[int, str]]) -> dict[str, Any]:
        mapped: dict[str, Any] = {}
        printed: dict[str, Any] = {}
        for index, field in columns:
            value = _cell(sheet, row, index)
            if value is None:
                continue
            if field.startswith("printed:"):
                printed[field.removeprefix("printed:")] = value if not isinstance(value, str) else value.strip()
                continue
            if field.startswith("inconsistent"):
                if _flag(value):
                    mapped[field] = True
                elif isinstance(value, str) and value.strip():
                    mapped[field] = True
                    mapped["inconsistentNote"] = value.strip()
                continue
            if field == "ref":
                number = _ref_number(value)
                if number is not None:
                    mapped[field] = number
                continue
            number = _number(value)
            if number is not None:
                mapped[field] = number
            elif isinstance(value, str) and value.strip():
                printed[field] = value.strip()
        if printed:
            mapped["printed"] = printed
        return mapped

    @staticmethod
    def _row_flagged(row: dict[str, Any]) -> bool:
        return any(key.startswith("inconsistent") and row.get(key) is True for key in row)

    @staticmethod
    def _row_key(row: dict[str, Any], property_name: str) -> tuple[Any, ...]:
        masses = tuple(row.get(key) for key in (
            "massFraction",
            "massFraction1",
            "massFraction2",
            "massFraction3",
            "massFraction4",
        ))
        return (row.get("temperatureC"), masses, row.get(_PRIMARY[property_name]), row.get("ref"))

    @staticmethod
    def _order_row(row: dict[str, Any]) -> dict[str, Any]:
        ordered = {key: row[key] for key in _ROW_ORDER if key in row}
        if "printed" in row:
            ordered["printed"] = row["printed"]
        return ordered

    @staticmethod
    def _read_fit_row(
        sheet: Any,
        row: int,
        label: str,
        coefficients: dict[str, float],
        valid_range: dict[str, float],
        statistics: dict[str, float],
    ) -> None:
        number = None
        for column in range(1, sheet.ncols):
            number = _number(_cell(sheet, row, column))
            if number is not None:
                break
        if number is None:
            return
        coeff = _coeff_key(label)
        folded = label.lower()
        if coeff:
            coefficients[coeff] = number
        elif folded in _RANGE_LABELS:
            valid_range[_RANGE_LABELS[folded]] = number
        elif folded in _STAT_LABELS:
            statistics[_STAT_LABELS[folded]] = number

    @staticmethod
    def _sheet_references(sheet: Any, header_row: int) -> list[dict[str, str]]:
        found: list[dict[str, str]] = []
        for row in range(header_row):
            number = _ref_number(_cell(sheet, row, 1))
            text = _cell(sheet, row, 2)
            if number is None or not isinstance(text, str) or not text.strip():
                continue
            found.append({"number": number, "text": _clean(text)})
        return found

    @staticmethod
    def _molar_masses(sheet: Any, header_row: int, solute_count: int) -> list[float]:
        if solute_count < 2:
            return []
        for row in range(header_row):
            for column in range(sheet.ncols):
                if _label(_cell(sheet, row, column) or "") != "MW":
                    continue
                masses: list[float] = []
                for offset in range(column + 1, sheet.ncols):
                    number = _number(_cell(sheet, row, offset))
                    if number is None:
                        if masses:
                            break
                        continue
                    masses.append(number)
                return masses[:solute_count]
        return []

    @staticmethod
    def _bibliography(path: Path, xlrd: Any) -> list[dict[str, str]]:
        if not path.is_file():
            return []
        sheet = xlrd.open_workbook(path).sheet_by_name("Index")
        entries: list[dict[str, str]] = []
        for row in range(1, sheet.nrows):
            short = _cell(sheet, row, 0)
            detailed = _cell(sheet, row, 1)
            number = _ref_number(_cell(sheet, row, 2))
            text = detailed if isinstance(detailed, str) and detailed.strip() else short
            if number is None or not isinstance(text, str):
                continue
            entry = {"number": number, "text": _clean(text)}
            if isinstance(short, str) and _clean(short) and _clean(short) != entry["text"]:
                entry["short"] = _clean(short)
            entries.append(entry)
        entries.sort(key=lambda item: int(item["number"]) if item["number"].isdigit() else 0)
        return entries

    @staticmethod
    def _parameter_sheet(path: Path, xlrd: Any) -> dict[str, Any]:
        book = xlrd.open_workbook(path)
        salts = book.sheet_by_name("Salts")
        names: dict[str, int] = {}
        for column in range(1, salts.ncols):
            name = _cell(salts, 1, column)
            if not isinstance(name, str) or name in {"Average", "Median"}:
                break
            names[name] = column
        checks_by_row: list[tuple[int, str, float, float]] = []
        for row in range(salts.nrows):
            label = _norm_header(_label(_cell(salts, row, 0) or ""))
            match = _CHECK.search(label)
            if not match:
                continue
            kind = match.group(1).lower()
            property_name = "heatCapacity" if kind in {"cp", "heat capacity"} else kind
            checks_by_row.append((row, property_name, float(match.group(2)), float(match.group(3))))
        parameters: dict[str, Any] = {}
        for name, column in names.items():
            checks = []
            for row, property_name, mass_fraction, temperature in checks_by_row:
                value = _number(_cell(salts, row, column))
                if value is None:
                    continue
                checks.append({
                    "property": property_name,
                    "massFraction": mass_fraction,
                    "temperatureC": temperature,
                    "value": value,
                })
            parameters[name] = {
                "molarMassGMol": _number(_cell(salts, 2, column)),
                "checks": checks,
            }
        parameters["water"] = LaliberteFigshareDataset._water(book.sheet_by_name("CpData"))
        return parameters

    @staticmethod
    def _water(sheet: Any) -> dict[str, Any]:
        notes = []
        for row in range(3):
            text = _label(_cell(sheet, row, 0) or "")
            if text:
                notes.append(_clean(text))
        rows = []
        for row in range(sheet.nrows):
            temperature = _number(_cell(sheet, row, 0))
            heat_capacity = _number(_cell(sheet, row, 1))
            if temperature is None or heat_capacity is None:
                continue
            rows.append({
                "temperatureC": temperature,
                "heatCapacityKjKgK": heat_capacity,
            })
        return {
            "format": {"id": WATER_KIND, "version": 1},
            "id": "water",
            "basis": {"ref": RefKey.Laliberte2009.value},
            "notes": notes,
            "density": {
                "equation": (
                    "ρ_water = (((((b5*t + b4)*t + b3)*t + b2)*t + b1)*t + b0) "
                    "/ (1 + d1*t), t in °C, ρ in kg/m3. Workbook function DensityWater."
                ),
                "coefficients": dict(_WATER_DENSITY),
                "unit": "kg/m3",
            },
            "viscosity": {
                "equation": (
                    "η_water = (t + n0) / ((n2*t + n1)*t + n3), t in °C, η in mPa·s. "
                    "Workbook function ViscosityWater."
                ),
                "coefficients": dict(_WATER_VISCOSITY),
                "unit": "mPa.s",
            },
            "heatCapacity": {
                "equation": (
                    "Quadratic interpolation of the table at a constant temperature step "
                    "(Bevington 1969), as workbook function CpWater. On a listed "
                    "temperature the value is the table entry."
                ),
                "unit": "kJ/kg/K",
                "rows": rows,
            },
        }

    @staticmethod
    def write(directory: Path, document: dict[str, Any]) -> dict[str, Any]:
        directory.mkdir(parents=True, exist_ok=True)
        for stale in directory.glob("*.json"):
            stale.unlink()
        for record in document["records"]:
            path = directory / f"{record['id']}.json"
            _dump(path, record)
        bibliography = {
            "format": {"id": BIBLIOGRAPHY_KIND, "version": 1},
            "id": "references",
            "basis": {"ref": RefKey.Laliberte2009.value},
            "entries": document["bibliography"],
        }
        _dump(directory / "references.json", bibliography)
        _dump(directory / "water.json", document["water"])
        return {
            "directory": str(directory),
            "recordCount": len(document["records"]),
            "rowCount": sum(
                len(prop["rows"])
                for record in document["records"]
                for prop in record["properties"].values()
            ),
            "warningCount": len(document["warnings"]),
        }

    @staticmethod
    def subject(title: str) -> str:
        for prefix in _TITLE_PREFIXES:
            if title.startswith(prefix):
                return title[len(prefix):].strip()
        return title
