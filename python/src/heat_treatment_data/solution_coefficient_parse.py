"""
heat_treatment_data.solution_coefficient_parse — coefficient rows from Surya text.

A calculated column is not a coefficient. A formula the subscript does not
resolve is omitted and listed. A printed ``× 10^n`` or ``E-n`` is applied
before the number is returned.

Refs:
  [104] AseyevMethods2001
  [105] Matubayasi2014
  docs/DATASET_ORGANIZATION.md
"""

from __future__ import annotations

import re

from heat_treatment_data.solution_coefficient_ion_parse import SolutionCoefficientIonParse
from heat_treatment_data.solution_ocr_text import SolutionOcrText

_W_LINE = re.compile(
    r"W\s*_?\{?\s*(\d+)\s*[a-zA-Z]*\s*\}?\s*=\s*"
    r"([+-]?\d+(?:\.\d+)?)"
    r"(?:\s*(?:\\text\{\s*)?(?:E|e)\s*([+-]?)\s*\}?\s*(\d+))?",
)
_A_LINE = re.compile(
    r"A\(\s*(\d+)\s*\)\s*=\s*([+-]?\d+(?:\.\d+)?)",
)
# Printed bounds use a tight hyphen (``5-45``). Spaced ``18.01 -0.9`` is a
# signed coefficient, and ``BaBr2 -0.278`` must not become mass 2–0.278.
_RANGE = re.compile(r"(?<![\d.])(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)(?![\d.])")
_INLINE_COUNT = {"1.1": 3, "4.1": 4, "5.1": 1, "6.2": 4}
_TOPIC_TABLES = {
    "density": {"1.1"},
    "activity": {"2.4", "2.5", "2.6", "2.7"},
    "vapor-pressure": {"3.1"},
    "heat-capacity": {"4.1"},
    "thermal-conductivity": {"5.1"},
    "viscosity": {"6.2"},
    "electrical-conductivity": {"6.3", "6.4", "6.6"},
}
_TABLE = re.compile(r"Table\s+([0-9]+\.[0-9]+)", re.I)
_FACTOR = re.compile(
    r"([0-9]+\.[0-9]+)\s*\(\s*1\s*[-−]\s*a",
    re.I,
)
_NAMED = re.compile(
    r"(?<![A-Za-z])(B|b|T_c|Tc|T_0|T0|mu|μ)\s*&?=\s*"
    r"([+-]?\d+(?:\.\d+)?)"
    r"(?:\s*(?:\\cdot|·|×|\*)\s*10\s*\^\s*\{?\s*([+-]?\d+)\s*\}?"
    r"|\s*(?:\\times\s*|×\s*)?10\s*\^\s*\{?\s*([+-]?\d+)\s*\}?)?",
)
# Aseyev prints m for μ only on the water-constant line with B and T_0.
_ASEYEV_M = re.compile(
    r"(?<![A-Za-z])m\s*=\s*([+-]?\d+(?:\.\d+)?)",
)


class SolutionCoefficientParse:
    """Read fitted numbers. Pages that show digits but match no row are unparsed."""

    @staticmethod
    def parse_page(page: int, text: str, topic: str) -> dict:
        if topic == "matubayasi-slope":
            return SolutionCoefficientParse._slopes(page, text)
        if topic == "matubayasi-water":
            return {
                "rows": [],
                "unresolved": [],
                "captionOnly": True,
                "formula": SolutionCoefficientParse.water_constants(text),
            }
        if topic in {"formula", "matubayasi-linear"}:
            return {"rows": [], "unresolved": [], "captionOnly": True, "formula": _formula(text)}
        rows, unresolved = SolutionCoefficientParse._rows(page, text, topic)
        floats = SolutionOcrText.floats(text)
        caption_only = not rows and not unresolved and len(floats) < 2
        return {
            "rows": rows,
            "unresolved": unresolved,
            "captionOnly": caption_only,
            "formula": _formula(text) if "(5.4)" in text or "(5.5)" in text else None,
        }

    @staticmethod
    def water_constants(text: str) -> dict | None:
        """Pure-water B, b, mu, and Tc. The solution factor is not required."""
        found = _named_water(text)
        if any(name not in found for name in ("B", "b", "mu", "Tc")):
            return None
        return found

    @staticmethod
    def _rows(page: int, text: str, topic: str) -> tuple[list[dict], list[dict]]:
        table_ids = _TABLE.findall(text)
        allowed = _TOPIC_TABLES.get(topic)
        if allowed:
            table_ids = [item for item in table_ids if item in allowed] or table_ids
        preferred = (
            [item for item in table_ids if item in _INLINE_COUNT or item in {"3.1", "6.3", "6.4", "6.6"}]
            or [item for item in table_ids if item.startswith("2.") or item.startswith("6.")]
        )
        table_id = preferred[0] if preferred else (table_ids[0] if table_ids else "")
        if table_id in {"6.3", "6.4"}:
            return SolutionCoefficientIonParse.parse(page, text, table_id, topic)
        labeled = SolutionCoefficientParse._labeled(page, text, table_id, topic)
        if labeled[0] or labeled[1]:
            return labeled
        if table_id in _INLINE_COUNT:
            return SolutionCoefficientParse._inline(page, text, table_id, topic, _INLINE_COUNT[table_id])
        return [], []

    @staticmethod
    def _labeled(page: int, text: str, table_id: str, topic: str) -> tuple[list[dict], list[dict]]:
        rows: list[dict] = []
        unresolved: list[dict] = []
        current: str | None = None
        coefficients: dict[str, float] = {}
        for raw in text.splitlines():
            line = raw.strip()
            if not line:
                continue
            token = line.split()[0]
            named = SolutionOcrText.formula(token)
            w_match = _W_LINE.search(line)
            a_match = _A_LINE.search(line)
            plain_token = SolutionOcrText.latex_plain(token)
            coefficient_token = bool(re.fullmatch(r"[WA](?:\(\d+\)|\d+[a-zA-Z]*)?", plain_token))
            if named:
                if current and coefficients:
                    rows.append(_group(page, table_id, topic, current, coefficients))
                current = named
                coefficients = {}
            elif token[:1].isalpha() and not coefficient_token and (w_match or a_match):
                unresolved.append({
                    "page": page,
                    "token": SolutionOcrText.latex_plain(token) or token,
                    "reason": "formula subscript is not resolved",
                })
                current = None
                coefficients = {}
            for match in _W_LINE.finditer(line):
                if not current:
                    break
                key = f"w{match.group(1)}"
                if key in coefficients and match.group(1) == "0":
                    rows.append(_group(page, table_id, topic, current, coefficients))
                    coefficients = {}
                sign = match.group(3) or ""
                digits = match.group(4)
                power = int(f"{sign}{digits}") if digits is not None else 0
                coefficients[key] = float(match.group(2)) * (10.0 ** power)
            for match in _A_LINE.finditer(line):
                if current:
                    coefficients[f"a{match.group(1)}"] = float(match.group(2))
        if current and coefficients:
            rows.append(_group(page, table_id, topic, current, coefficients))
        return rows, unresolved

    @staticmethod
    def _inline(page: int, text: str, table_id: str, topic: str, count: int) -> tuple[list[dict], list[dict]]:
        header = "\n".join(text.splitlines()[:8])
        powers = SolutionOcrText.column_powers(header, count)
        rows: list[dict] = []
        unresolved: list[dict] = []
        if powers is None:
            return [], [{"page": page, "token": table_id, "reason": "column scale is not a single printed power"}]
        names = ["b"] if table_id == "5.1" else [f"a{index}" for index in range(count)]
        previous: str | None = None
        for raw in text.splitlines():
            line = raw.strip()
            parts = line.split()
            if len(parts) < count:
                continue
            formula = SolutionOcrText.formula(parts[0])
            values = SolutionOcrText.floats(line)
            if formula is None:
                # Continuation rows start with a coefficient digit, not a salt name.
                if (
                    previous is not None
                    and len(values) >= count
                    and _RANGE.search(line)
                    and not parts[0][:1].isalpha()
                ):
                    formula = previous
                else:
                    if parts[0][:1].isalpha() and len(values) >= count:
                        unresolved.append({
                            "page": page,
                            "token": SolutionOcrText.latex_plain(parts[0]) or parts[0],
                            "reason": "formula subscript is not resolved",
                        })
                    continue
            if len(values) < count:
                continue
            previous = formula
            coefficients = {
                name: SolutionOcrText.times_ten(values[index], powers[index])
                for index, name in enumerate(names)
            }
            ranges = [
                (float(a), float(b))
                for a, b in _RANGE.findall(line)
                if float(a) <= float(b)
            ]
            row = _group(page, table_id, topic, formula, coefficients)
            if ranges:
                row["massPercentFrom"] = ranges[0][0]
                row["massPercentTo"] = ranges[0][1]
            if len(ranges) > 1:
                row["celsiusFrom"] = ranges[1][0]
                row["celsiusTo"] = ranges[1][1]
            rows.append(row)
        return rows, unresolved

    @staticmethod
    def _slopes(page: int, text: str) -> dict:
        header = _temperature_header(text)
        rows: list[dict] = []
        unresolved: list[dict] = []
        if not header:
            return {
                "rows": [],
                "unresolved": [],
                "captionOnly": len(SolutionOcrText.floats(text)) < 2,
                "formula": None,
            }
        scale = 1e-3 if re.search(r"mN", text) else 1.0
        for raw in text.splitlines():
            parts = raw.split()
            if len(parts) < 2:
                continue
            formula = SolutionOcrText.formula(parts[0])
            values = SolutionOcrText.floats(raw)
            if formula is None:
                if parts[0][:1].isalpha() and len(values) == len(header):
                    unresolved.append({
                        "page": page,
                        "token": SolutionOcrText.latex_plain(parts[0]) or parts[0],
                        "reason": "formula subscript is not resolved",
                    })
                continue
            if len(values) != len(header):
                continue
            rows.append({
                "page": page,
                "tableId": "A.41",
                "topic": "matubayasi-slope",
                "formula": formula,
                "coefficients": {"dGammaDm": [value * scale for value in values]},
                "celsius": header,
            })
        return {"rows": rows, "unresolved": unresolved, "captionOnly": False, "formula": None}


def _group(page: int, table_id: str, topic: str, formula: str, coefficients: dict[str, float]) -> dict:
    return {
        "page": page,
        "tableId": table_id,
        "topic": topic,
        "formula": formula,
        "coefficients": coefficients,
    }


def _named_water(text: str) -> dict[str, float]:
    found: dict[str, float] = {}
    for match in _NAMED.finditer(text):
        key = match.group(1)
        value = float(match.group(2))
        power = match.group(3) or match.group(4)
        power_value = int(power) if power is not None else None
        line = text[max(0, match.start() - 80): match.end() + 80]
        if key == "B":
            # Worked examples reuse B= for intermediate algebra; keep the (5.5) line.
            if power_value is not None:
                found["B"] = value * 10.0 ** power_value
            elif re.search(r"mN", line) or (10 < value < 400 and re.search(r"T_?[c0]|b\s*=", line)):
                found["B"] = value * 1e-3
            elif value <= 10:
                found["B"] = value
        elif key == "b":
            if abs(value) <= 2:
                found["b"] = value
        elif key in {"mu", "μ"}:
            if 0 < value < 5:
                found["mu"] = value
        elif key in {"Tc", "T_c", "T0", "T_0"}:
            if 500 < value < 800:
                found["Tc"] = value
    for raw in text.splitlines():
        if not re.search(r"\bB\s*=", raw) or not re.search(r"T_?[c0]\s*=", raw, re.I):
            continue
        match = _ASEYEV_M.search(raw)
        if match is not None:
            value = float(match.group(1))
            if 0 < value < 5:
                found["mu"] = value
    return found


def _formula(text: str) -> dict | None:
    """Equation (5.4) and (5.5). ``B`` is stored in N/m. Partial pages are kept."""
    found = _named_water(text)
    factor = _FACTOR.search(text)
    if factor is not None:
        found = {**found, "factor": float(factor.group(1))}
    if not found:
        return None
    return found


def _temperature_header(text: str) -> list[float]:
    lines = text.splitlines()
    for index, raw in enumerate(lines):
        if "temperature" not in raw.lower():
            continue
        if re.search(r"\btable\b", raw, re.I):
            continue
        candidate = raw if len(SolutionOcrText.numbers(raw)) >= 2 else (
            lines[index + 1] if index + 1 < len(lines) else ""
        )
        if re.search(r"[A-Za-z]", candidate) and "°" not in candidate and "deg" not in candidate.lower():
            continue
        values = SolutionOcrText.numbers(candidate)
        if len(values) >= 2 and all(-20 <= value <= 400 for value in values):
            return values
    return []
