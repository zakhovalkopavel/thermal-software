"""
heat_treatment_data.solution_coefficient_ion_parse — Tables 6.3 and 6.4.

Ion rows are not salt formulas. A printed dash is a missing coefficient.

Refs:
  [104] AseyevMethods2001
  docs/DATASET_ORGANIZATION.md
"""

from __future__ import annotations

import re

from heat_treatment_data.solution_ocr_text import SolutionOcrText

_ION = re.compile(r"^([A-Za-z][A-Za-z0-9()]*)([0-9]*[+-])$|^([A-Za-z][A-Za-z0-9()]*[+-])$")
_RANGE = re.compile(r"(?<!\d)(\d+(?:\.\d+)?)\s*-<?\s*(\d+(?:\.\d+)?)")
_COUNTS = {"6.3": ("b", 7), "6.4": ("a", 4)}


class SolutionCoefficientIonParse:
    """Limiting-conductivity coefficient rows keyed by ion."""

    @staticmethod
    def parse(page: int, text: str, table_id: str, topic: str) -> tuple[list[dict], list[dict]]:
        if table_id not in _COUNTS:
            return [], []
        prefix, count = _COUNTS[table_id]
        rows: list[dict] = []
        unresolved: list[dict] = []
        current: str | None = None
        for raw in text.splitlines():
            line = raw.strip()
            if not line or line.startswith("P ") or line.startswith("P=") or "Designations" in line:
                continue
            token = line.split()[0]
            ion = _ion(token)
            body = line if ion is None else line[len(token):].strip()
            if ion is not None:
                current = ion
            elif current is None:
                if token[:1].isalpha() and SolutionOcrText.floats(line):
                    unresolved.append({
                        "page": page,
                        "token": SolutionOcrText.latex_plain(token) or token,
                        "reason": "formula subscript is not resolved",
                    })
                continue
            values = _coefficient_values(body)
            if len(values) < 1:
                continue
            coeffs = values[:count]
            coefficients = {f"{prefix}{index}": value for index, value in enumerate(coeffs)}
            row = {
                "page": page,
                "tableId": table_id,
                "topic": topic,
                "formula": current,
                "coefficients": coefficients,
            }
            ranges = [(float(a), float(b)) for a, b in _RANGE.findall(body)]
            if ranges:
                row["celsiusFrom"] = ranges[0][0]
                row["celsiusTo"] = ranges[0][1]
            rows.append(row)
        return rows, unresolved


def _ion(token: str) -> str | None:
    plain = SolutionOcrText.latex_plain(token)
    match = _ION.match(plain)
    if match is None:
        return None
    return plain


def _coefficient_values(body: str) -> list[float]:
    """Skip range tokens and dash placeholders; keep coefficient decimals."""
    cleaned = _RANGE.sub(" ", body)
    cleaned = re.sub(r"(?<![\d.])-(?![\d.])", " ", cleaned)
    cleaned = cleaned.replace(r"\cdot", " ")
    return SolutionOcrText.floats(cleaned)
