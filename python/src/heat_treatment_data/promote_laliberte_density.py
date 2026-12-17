"""Promote the Laliberté–Cooper 2004 density report to one file per solute.

Measured columns and the published fit stay. Calculated columns that only
repeat the fit (apparent volume, density, residuals, residual square, and the
pure-water density used inside the sheet) are left out.

Refs:
  [96] LaliberteCooper2004
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from heat_treatment_data.writers import (
    clear_kind_dir,
    load_or_empty_index,
    replace_kind_entries,
    write_index,
    write_record,
)
from references import RefKey

KIND = "solution-density-dataset"

_OMITTED_POINT_FIELDS = frozenset({
    "apparentVolumeCalcM3Kg",
    "densityCalcKgM3",
    "densityResidualKgM3",
    "apparentVolumeResidualM3Kg",
    "densityResidualSquare",
    "waterDensityKgM3",
    "overflow",
})

_ROW_ORDER = (
    "usedInFit",
    "temperatureC",
    "massFraction",
    "molality",
    "molarity",
    "densityKgM3",
    "ref",
    "apparentVolumeExpM3Kg",
    "inconsistentDensity",
    "inconsistentApparentVolume",
    "deltaDensity",
    "apparentMolarVolume",
    "relativeDensity",
    "relativeDensityResidual",
    "relativeDensityMilli",
    "apparentMolalVolumeCm3Mol",
    "molarRatio",
    "massPercent",
    "gramsPerLitre",
    "normality",
)

_STAT_DROP = frozenset({
    "printedRows",
    "declaredRows",
    "Avg dens res",
    "Std dens res",
    "Std app vol res",
})

_STAT_RENAME = {
    "No of points in corr": "correlationPointCount",
    "No of inconsistent poin": "inconsistentPointCount",
}

_UNITS = {
    "temperatureC": "°C",
    "massFraction": "1",
    "molality": "mol/kg",
    "molarity": "mol/L",
    "densityKgM3": "kg/m3",
    "apparentVolumeExpM3Kg": "m3/kg",
    "deltaDensity": "kg/m3",
    "apparentMolarVolume": "cm3/mol",
    "relativeDensity": "1",
    "relativeDensityResidual": "1",
    "relativeDensityMilli": "1",
    "apparentMolalVolumeCm3Mol": "cm3/mol",
    "molarRatio": "1",
    "massPercent": "%",
    "gramsPerLitre": "g/L",
    "normality": "eq/L",
}

_COEFFICIENTS = ("c0", "c1", "c2", "c3", "c4")


class LaliberteDensityDataset:
    """One ``solution-density-dataset`` record per solute."""

    @staticmethod
    def record_id(solute: str) -> str:
        slug = re.sub(r"[^a-z0-9]", "", solute.lower())
        return f"laliberte-{slug}-density"

    @staticmethod
    def records(document: dict[str, Any]) -> list[dict[str, Any]]:
        ref = document.get("ref")
        if ref != RefKey.LaliberteCooper2004.value:
            raise ValueError(f"expected {RefKey.LaliberteCooper2004.value}, got {ref}")
        built = [
            LaliberteDensityDataset._record(solute)
            for solute in document["solutes"]
        ]
        built.sort(key=lambda record: record["id"])
        return built

    @staticmethod
    def write(processed: Path, document: dict[str, Any]) -> dict[str, Any]:
        records = LaliberteDensityDataset.records(document)
        clear_kind_dir(processed, KIND)
        index = load_or_empty_index(processed)
        entries: dict[str, dict] = {}
        for record in records:
            entries[record["id"]] = write_record(
                processed,
                KIND,
                record,
                label=f"{record['solute']} density ({len(record['rows'])} rows)",
            )
        replace_kind_entries(index, KIND, entries)
        write_index(processed, index)
        return {
            "kind": KIND,
            "soluteCount": len(records),
            "pointCount": sum(len(record["rows"]) for record in records),
        }

    @staticmethod
    def _record(solute: dict[str, Any]) -> dict[str, Any]:
        name = solute["solute"]
        rows = [LaliberteDensityDataset._row(point) for point in solute["points"]]
        present = {key for row in rows for key in row}
        units = {
            key: unit
            for key, unit in _UNITS.items()
            if key in present or key in ("temperatureC", "massFraction", "densityKgM3")
        }
        pages = list(solute["pages"])
        return {
            "format": {"id": KIND, "version": 1},
            "id": LaliberteDensityDataset.record_id(name),
            "solute": name,
            "property": "density",
            "equation": solute["equation"],
            "coefficients": {
                key: solute["coefficients"][key] for key in _COEFFICIENTS
            },
            "validRange": dict(solute["validRange"]),
            "statistics": LaliberteDensityDataset._statistics(solute["statistics"]),
            "references": list(solute["references"]),
            "pages": pages,
            "units": units,
            "confidence": "measured",
            "basis": {"ref": RefKey.LaliberteCooper2004.value, "pages": pages},
            "rows": rows,
        }

    @staticmethod
    def _row(point: dict[str, Any]) -> dict[str, Any]:
        kept = {
            key: value
            for key, value in point.items()
            if key not in _OMITTED_POINT_FIELDS and value is not None
        }
        ordered = {key: kept.pop(key) for key in _ROW_ORDER if key in kept}
        ordered.update(kept)
        return ordered

    @staticmethod
    def _statistics(raw: dict[str, Any]) -> dict[str, float]:
        stats: dict[str, float] = {}
        for key, value in raw.items():
            if key in _STAT_DROP:
                continue
            name = _STAT_RENAME.get(key, key)
            stats[name] = value
        return stats
