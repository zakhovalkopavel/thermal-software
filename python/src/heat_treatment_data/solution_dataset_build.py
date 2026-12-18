"""
heat_treatment_data.solution_dataset_build — write solution datasets from Surya.

Nothing is written under ``shared/processed`` when a mapped page is missing
or a coefficient or measurement page was not read. Calculated columns stay
out of the measurement files. Checkpoint cases need two printed temperatures.

Refs:
  docs/DATASET_ORGANIZATION.md
  docs/AUTHOR_CHECKPOINT_TESTS.md
  docs/scripts/OCR_POLICY.md
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

from heat_treatment_data.solution_checkpoint_parse import SolutionCheckpointParse
from heat_treatment_data.solution_coefficient_parse import SolutionCoefficientParse
from heat_treatment_data.solution_measurement_files import SolutionMeasurementFiles
from heat_treatment_data.solution_measurement_parse import SolutionMeasurementParse
from heat_treatment_data.solution_ocr_gate import MissingOcr, SolutionOcrGate
from heat_treatment_ocr.paths import report_dir

_EXPRESSIONS = {
    "density": [{"id": "1.1", "expression": "Table 1.1 density coefficients"}],
    "activity": [{"id": "2.15", "expression": "Table 2.4–2.10 activity coefficients"}],
    "vapor-pressure": [
        {"id": "3.2", "expression": "P_star = w0 + w1*t + w2*m + w3*t^2 + w4*m*t + w5*m*t^2"},
        {"id": "3.1", "expression": "P = P_w * 10^(sum(m_i * P_star_i))"},
        {"id": "2.32", "expression": "a_w = P / P_w"},
    ],
    "heat-capacity": [{"id": "4.1", "expression": "Table 4.1 heat-capacity coefficients"}],
    "thermal-conductivity": [{"id": "5.1", "expression": "lambda = lambda_w * (1 + sum(b_i * c_i))"}],
    "viscosity": [{"id": "6.2", "expression": "Table 6.2 viscosity coefficients"}],
    "electrical-conductivity": [{"id": "6.4", "expression": "Tables 6.3–6.6 electrical-conductivity coefficients"}],
    "surface-tension": [
        {"id": "5.4", "expression": "sigma = sigma_w + factor * (1 - a_w)"},
        {"id": "5.5", "expression": "sigma_w = B * tau^mu * (1 + b * tau); tau = (Tc - T) / Tc"},
    ],
    "matubayasi-slope": [
        {"id": "A.41", "expression": "gamma = gamma_w + (d gamma / d m) * m"},
    ],
}


class SolutionDatasetBuild:
    """One step. Exit 1 leaves ``shared/processed`` unchanged."""

    @staticmethod
    def build(page_map: Path, step: str, solution_dir: Path, root: Path | None = None) -> int:
        try:
            pages = SolutionOcrGate.collect(page_map, step, root)
        except MissingOcr as exc:
            print(str(exc))
            return 1
        if step == "coefficients":
            documents, gaps = _coefficients(pages)
        else:
            documents, gaps = _measurements(pages)
        gap_path = report_dir(root) / "solution-ocr" / f"dataset-gaps-{step}.json"
        gap_path.parent.mkdir(parents=True, exist_ok=True)
        gap_path.write_text(json.dumps(gaps, indent=2) + "\n", encoding="utf-8")
        if gaps["unparsed"]:
            print(f"unparsed pages: {len(gaps['unparsed'])}. Nothing written. See {gap_path}")
            return 1
        measurement_sources: set[str] = set()
        for relative, document in documents.items():
            path = solution_dir / relative
            if document.get("content") == "measurements":
                document = SolutionMeasurementFiles.write_merged(path, document)
                measurement_sources.add(
                    SolutionMeasurementFiles.source_id_from_ref(document["basis"]["ref"]),
                )
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8")
            print(f"wrote {path}")
        if measurement_sources:
            SolutionMeasurementFiles.remove_bundle_files(solution_dir, measurement_sources)
        if not documents:
            print(f"no dataset rows for step {step}. See {gap_path}")
            return 1
        return 0


def _coefficients(pages: list[dict]) -> tuple[dict[str, dict], dict]:
    rows_by_topic: dict[str, list[dict]] = defaultdict(list)
    unresolved: list[dict] = []
    unparsed: list[dict] = []
    formulas: list[tuple[int, dict]] = []
    water: dict | None = None
    for page in pages:
        if page["role"] == "checkpoint":
            parsed = SolutionCheckpointParse.parse_page(page["page"], page["text"], page["topic"])
            page["_checkpoint"] = parsed
            continue
        if page["role"] not in {"coefficient", "formula"}:
            continue
        parsed = SolutionCoefficientParse.parse_page(page["page"], page["text"], page["topic"])
        rows_by_topic[page["topic"]].extend(parsed["rows"])
        unresolved.extend(parsed["unresolved"])
        if parsed["formula"] and page["topic"] != "matubayasi-water":
            formulas.append((page["page"], parsed["formula"]))
        if page["topic"] == "matubayasi-water":
            if parsed["formula"] and all(name in parsed["formula"] for name in ("B", "b", "mu", "Tc")):
                water = parsed["formula"]
            else:
                unparsed.append({
                    "page": page["page"],
                    "sourceId": page["sourceId"],
                    "reason": "water formula was not read",
                })
        if page["role"] == "coefficient" and not parsed["captionOnly"] and not parsed["rows"] and not parsed["unresolved"]:
            unparsed.append({"page": page["page"], "sourceId": page["sourceId"], "reason": "coefficient page was not read"})
    surface = _merge_formula([part for _, part in formulas])
    has_surface_eq = any("(5.4)" in page["text"] or "(5.5)" in page["text"] for page in pages)
    if has_surface_eq and (
        surface is None
        or any(name not in surface for name in ("factor", "B", "b", "mu", "Tc"))
    ):
        unparsed.append({"page": 0, "sourceId": "aseyev-methods", "reason": "equations (5.4) and (5.5) were not read"})
    documents: dict[str, dict] = {}
    for topic, rows in rows_by_topic.items():
        if topic in {"formula", "matubayasi-water", "matubayasi-linear"} or not rows:
            continue
        documents[_coefficient_path(topic)] = _coefficient_document(topic, rows)
    if surface and "factor" in surface and all(name in surface for name in ("B", "b", "mu", "Tc")):
        surface_pages = sorted({
            number for number, part in formulas
            if "factor" in part or ("B" in part and "Tc" in part)
        })
        documents["aseyev-methods/surface-tension-coefficients.json"] = _surface_document(
            surface, surface_pages,
        )
    if water:
        documents["matubayasi2013/coefficients.json"] = _matubayasi_water(water, rows_by_topic["matubayasi-slope"])
    elif rows_by_topic["matubayasi-slope"]:
        documents["matubayasi2013/coefficients.json"] = _coefficient_document(
            "matubayasi-slope", rows_by_topic["matubayasi-slope"], ref="Matubayasi2014",
        )
    checkpoints = _checkpoint_document(pages)
    if checkpoints:
        documents["aseyev-methods/checkpoints.json"] = checkpoints
    return documents, {"unparsed": unparsed, "unresolved": unresolved}


def _measurements(pages: list[dict]) -> tuple[dict[str, dict], dict]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    unresolved: list[dict] = []
    unparsed: list[dict] = []
    for page in pages:
        if page["role"] != "measurement":
            continue
        parsed = SolutionMeasurementParse.parse_page(page["page"], page["text"], page["topic"])
        unresolved.extend(parsed["unresolved"])
        if not parsed["captionOnly"] and not parsed["points"] and not parsed["unresolved"]:
            unparsed.append({"page": page["page"], "sourceId": page["sourceId"], "reason": "measurement page was not read"})
        for point in parsed["points"]:
            grouped[page["sourceId"]].append(point)
    documents: dict[str, dict] = {}
    for source_id, points in grouped.items():
        if points:
            documents.update(SolutionMeasurementFiles.documents(source_id, points))
    return documents, {"unparsed": unparsed, "unresolved": unresolved}


def _coefficient_path(topic: str) -> str:
    if topic == "matubayasi-slope":
        return "matubayasi2013/coefficients.json"
    return f"aseyev-methods/{topic}-coefficients.json"


def _coefficient_document(topic: str, rows: list[dict], ref: str = "AseyevMethods2001") -> dict:
    tables: dict[str, dict] = {}
    for row in rows:
        table = tables.setdefault(row["tableId"] or topic, {
            "id": row["tableId"] or topic,
            "groups": [],
        })
        table["groups"].append({
            key: value
            for key, value in row.items()
            if key not in {"tableId", "topic", "page"}
        })
    return {
        "format": {"id": "solution-coefficient-table", "version": 1},
        "id": f"aseyev-methods-{topic}" if ref == "AseyevMethods2001" else "matubayasi2014-surface-tension",
        "content": "coefficients",
        "properties": [_property_name(topic)],
        "confidence": "fitted",
        "basis": {"ref": ref, "pages": _pages_list(rows)},
        "equations": _EXPRESSIONS.get(topic, [{"id": topic, "expression": topic}]),
        "tables": list(tables.values()),
    }


def _merge_formula(parts: list[dict]) -> dict | None:
    """Join factor and water constants that Surya split across formula pages.

    Later worked-example algebra must not overwrite a complete (5.5) set.
    """
    merged: dict = {}
    for part in parts:
        for key, value in part.items():
            if key in merged and key != "factor":
                continue
            merged[key] = value
    return merged or None


def _surface_document(constants: dict, pages: list[int]) -> dict:
    return {
        "format": {"id": "solution-coefficient-table", "version": 1},
        "id": "aseyev-methods-surface-tension",
        "content": "coefficients",
        "properties": ["surfaceTension"],
        "confidence": "fitted",
        "basis": {"ref": "AseyevMethods2001", "pages": pages},
        "equations": _EXPRESSIONS["surface-tension"],
        "constants": constants,
    }


def _matubayasi_water(water: dict, slopes: list[dict]) -> dict:
    document = _coefficient_document("matubayasi-slope", slopes, ref="Matubayasi2014") if slopes else {
        "format": {"id": "solution-coefficient-table", "version": 1},
        "id": "matubayasi2014-surface-tension",
        "content": "coefficients",
        "properties": ["surfaceTension"],
        "confidence": "fitted",
        "basis": {"ref": "Matubayasi2014"},
        "equations": [{"id": "3.1", "expression": "water surface tension"}],
        "tables": [],
    }
    document["constants"] = water
    document["equations"] = [
        {"id": "3.1", "expression": "sigma_w = B * tau^mu * (1 + b * tau); tau = (Tc - T) / Tc"},
        *_EXPRESSIONS["matubayasi-slope"],
    ]
    return document


def _checkpoint_document(pages: list[dict]) -> dict | None:
    cases = []
    for page in pages:
        parsed = page.get("_checkpoint")
        if not parsed:
            continue
        cases.extend(parsed["cases"])
    if not cases:
        return None
    mixtures = []
    for case in cases:
        mixture = next((item for item in mixtures if item["components"][0]["formula"] == case["formula"]), None)
        if mixture is None:
            mixture = {
                "components": [{"formula": case["formula"]}],
                "equation": case["equation"],
                "points": [],
            }
            mixtures.append(mixture)
        mixture["points"].extend(case["points"])
    kept = [mixture for mixture in mixtures if len({point["celsius"] for point in mixture["points"]}) >= 2]
    if not kept:
        return None
    return {
        "format": {"id": "solution-coefficient-table", "version": 1},
        "id": "aseyev-methods-checkpoints",
        "content": "checkpoints",
        "properties": ["checkpoint"],
        "confidence": "fitted",
        "basis": {"ref": "AseyevMethods2001"},
        "tables": [{"id": "worked-examples", "mixtures": kept}],
    }


def _property_name(topic: str) -> str:
    return {
        "surface-tension": "surfaceTension",
        "thermal-conductivity": "thermalConductivity",
        "vapor-pressure": "vaporPressure",
        "heat-capacity": "heatCapacity",
        "electrical-conductivity": "electricalConductivity",
        "matubayasi-slope": "surfaceTension",
        "equilibria": "vaporPressure",
    }.get(topic, topic)


def _pages_list(rows: list[dict]) -> list[int]:
    return sorted({int(row["page"]) for row in rows if "page" in row})
