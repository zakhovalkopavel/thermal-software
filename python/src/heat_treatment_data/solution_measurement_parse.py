"""
heat_treatment_data.solution_measurement_parse — experimental cells from Surya text.

A printed ``10^3`` or ``10^{-3}`` on a surface-tension caption is applied
before the number is stored in N/m. A blank cell is omitted. A calculated
column is not read here.

Refs:
  [102] AseyevProperties1999
  [103] AseyevEquilibria1999
  [105] Matubayasi2014
  docs/DATASET_ORGANIZATION.md
"""

from __future__ import annotations

import re

from heat_treatment_data.solution_ocr_text import SolutionOcrText

_SALT = re.compile(
    r"(?:of|over)\s+(\S+)",
    re.I,
)
_ISOTHERM = re.compile(
    r"t\s*=\s*([0-9]+(?:\.[0-9]+)?)\s*"
    r"(?:\^?\s*\\circ\s*(?:\\text\{C\}|\{?C\}?)|°\s*C|C\b)",
    re.I,
)
_SCALE = re.compile(r"10\s*(?:\^\s*\{?\s*-?\s*3\}?|-3)")
_TABLE_SALT = re.compile(
    r"(?:vapor pressure|activity of water|osmotic).{0,80}?\bover\s+(\S+)",
    re.I,
)


class SolutionMeasurementParse:
    """One experimental page. Too few aligned cells leaves the page unparsed."""

    @staticmethod
    def parse_page(page: int, text: str, topic: str) -> dict:
        if topic == "equilibria":
            return _parse_equilibria(page, text)
        return _parse_property(page, text, topic)


def _parse_property(page: int, text: str, topic: str) -> dict:
    chunks = _property_chunks(text, topic)
    if not chunks:
        return {
            "points": [],
            "unresolved": [],
            "captionOnly": len(SolutionOcrText.floats(text)) < 4,
        }
    points: list[dict] = []
    unresolved: list[dict] = []
    for chunk in chunks:
        if _ISOTHERM.search(chunk) and "mass content" in chunk.lower():
            parsed = _parse_isotherm_blocks(page, chunk, topic)
            points.extend(parsed["points"])
            unresolved.extend(parsed["unresolved"])
            continue
        if re.search(r"of some .+ salts", chunk, re.I):
            unresolved.append({
                "page": page,
                "token": "caption",
                "reason": "multi-salt column layout is not read",
            })
            continue
        formula = _salt(chunk)
        if formula is None and re.search(r"\bof\b|\bover\b", chunk, re.I):
            unresolved.append({
                "page": page,
                "token": "caption",
                "reason": "formula subscript is not resolved",
            })
            continue
        if formula is None:
            continue
        for point in _property_grid(chunk, topic):
            point["formula"] = formula
            point["page"] = page
            points.append(point)
    return {
        "points": points,
        "unresolved": unresolved,
        "captionOnly": not points and not unresolved and len(SolutionOcrText.floats(text)) < 4,
    }


def _property_chunks(text: str, topic: str) -> list[str]:
    """Keep only captions for this property so a dual page cannot cross-store values."""
    parts = re.split(
        r"(?=(?:^|\n)\s*(?:"
        r"\d+(?:\.\d+)?[a-z]?\s+(?:Surface tension\b|Thermal conductivity of\b)"
        r"|TABLE\s+A\.?\s*\d+"
        r"))",
        text,
        flags=re.I,
    )
    chunks: list[str] = []
    for part in parts:
        has_sigma = bool(re.search(
            r"surface tension(?:\s+\S+){0,8}\s+of\b|surface tension of",
            part,
            re.I,
        ))
        has_thermal = bool(re.search(r"thermal conductivity of", part, re.I))
        if topic == "surface-tension" and has_sigma and not has_thermal:
            chunks.append(part)
        elif topic == "thermal-conductivity" and has_thermal and not has_sigma:
            chunks.append(part)
    if chunks:
        return chunks
    if topic == "surface-tension" and re.search(r"surface tension", text, re.I):
        return [text]
    if topic == "thermal-conductivity" and re.search(r"thermal conductivity of", text, re.I):
        return [text]
    return []


def _parse_isotherm_blocks(page: int, text: str, topic: str) -> dict:
    """Several ``t = …`` + mass-content strips can share one PDF page."""
    scale = _scale(text, topic)
    key = "surfaceTension" if topic == "surface-tension" else "thermalConductivity"
    points: list[dict] = []
    unresolved: list[dict] = []
    chunks = re.split(r"(?=(?:^|\n)\s*\d+(?:\.\d+)?[a-z]?\s+Surface tension of\b)", text, flags=re.I)
    if len(chunks) <= 1:
        chunks = [text]
    for chunk in chunks:
        if "surface tension of" not in chunk.lower() and "thermal conductivity of" not in chunk.lower():
            continue
        isotherm = _ISOTHERM.search(chunk)
        if isotherm is None:
            continue
        formula = _salt(chunk)
        if formula is None:
            if re.search(r"\bof\b", chunk, re.I):
                unresolved.append({
                    "page": page,
                    "token": "caption",
                    "reason": "formula subscript is not resolved",
                })
            continue
        header = _header_after(chunk.splitlines(), "mass content")
        if not header:
            continue
        for raw in chunk.splitlines():
            if re.search(r"[A-Za-z]", raw):
                continue
            values = SolutionOcrText.numbers(raw)
            if len(values) != len(header):
                continue
            if values == header:
                continue
            for mass, value in zip(header, values):
                if not 0 <= mass <= 100:
                    continue
                points.append({
                    "formula": formula,
                    "page": page,
                    "celsius": float(isotherm.group(1)),
                    "massPercent": mass,
                    key: value * scale,
                })
            break
    return {
        "points": points,
        "unresolved": unresolved,
        "captionOnly": not points and not unresolved and len(SolutionOcrText.floats(text)) < 4,
    }


def _parse_equilibria(page: int, text: str) -> dict:
    points: list[dict] = []
    unresolved: list[dict] = []
    blocks = re.split(r"(?=(?:^|\n)\s*Table\s+\d)", text, flags=re.I)
    if len(blocks) <= 1:
        blocks = [text]
    for block in blocks:
        if not re.search(r"vapor pressure|activity of water|osmotic", block, re.I):
            continue
        formula = _equilibria_salt(block)
        if formula is None:
            if re.search(r"\bover\b", block, re.I):
                unresolved.append({
                    "page": page,
                    "token": "caption",
                    "reason": "formula subscript is not resolved",
                })
            continue
        points.extend(_equilibria_sections(page, formula, block.splitlines()))
    return {
        "points": points,
        "unresolved": unresolved,
        "captionOnly": not points and not unresolved and len(SolutionOcrText.floats(text)) < 4,
    }


def _equilibria_sections(page: int, formula: str, lines: list[str]) -> list[dict]:
    """One table can print several temperature strips."""
    points: list[dict] = []
    index = 0
    while index < len(lines):
        if "temperature" not in lines[index].lower():
            index += 1
            continue
        temps, consumed = _temperature_strip(lines, index)
        index += consumed
        if not temps:
            continue
        width = 2 + 3 * len(temps)
        while index < len(lines):
            raw = lines[index]
            if "temperature" in raw.lower():
                break
            if re.search(r"\bTable\s+\d", raw, re.I):
                break
            index += 1
            if re.search(r"[A-Za-z]", raw):
                continue
            values = SolutionOcrText.numbers(raw)
            if len(values) != width:
                continue
            mass = values[0]
            if not 0 <= mass <= 100:
                continue
            body = values[2:]
            for offset, celsius in enumerate(temps):
                pressure, activity, osmotic = body[offset * 3:(offset + 1) * 3]
                if not 0 <= activity <= 1.5:
                    continue
                points.append({
                    "formula": formula,
                    "page": page,
                    "celsius": celsius,
                    "massPercent": mass,
                    "molality": values[1],
                    "vaporPressure": pressure,
                    "waterActivity": activity,
                    "osmoticCoefficient": osmotic,
                })
    return points


def _temperature_strip(lines: list[str], index: int) -> tuple[list[float], int]:
    """Return temperatures and how many lines were used from ``index``."""
    raw = lines[index]
    if len(SolutionOcrText.numbers(raw)) >= 1:
        values = SolutionOcrText.numbers(raw)
        if values and all(-20 <= value <= 500 for value in values):
            return values, 1
    if index + 1 >= len(lines):
        return [], 1
    nxt = lines[index + 1]
    if re.search(r"[A-Za-z]", nxt) and "°" not in nxt:
        return [], 1
    values = SolutionOcrText.numbers(nxt)
    if values and all(-20 <= value <= 500 for value in values):
        return values, 2
    return [], 1


def _salt(text: str) -> str | None:
    match = _SALT.search(text)
    if match is not None:
        named = SolutionOcrText.formula(match.group(1).rstrip(".,;:"))
        if named is not None:
            return named
    # Matubayasi: "Surface Tension … of Sodium Chloride NaCl Solutions"
    caption = next(
        (
            raw for raw in text.splitlines()
            if re.search(r"surface tension", raw, re.I) and re.search(r"\bof\b", raw, re.I)
        ),
        "",
    )
    if not caption:
        return None
    plain = SolutionOcrText.latex_plain(caption)
    for token in reversed(re.findall(r"[A-Za-z][A-Za-z0-9()]*", plain)):
        if token.lower() in {"surface", "tension", "solutions", "solution", "of", "table", "some", "sodium", "salts"}:
            continue
        named = SolutionOcrText.formula(token)
        if named is not None:
            return named
    organic = re.search(r"\bof\s+([A-Z][a-z]+(?:ose|ate|ol)?)\b", plain)
    if organic is not None:
        return organic.group(1)
    return None


def _equilibria_salt(text: str) -> str | None:
    match = _TABLE_SALT.search(text) or _SALT.search(text)
    if match is None:
        return None
    token = match.group(1).rstrip(".,;:")
    # Drop trailing "solutions" OCR glue such as BaBr2solutions
    token = re.sub(r"(?i)solutions?$", "", token)
    return SolutionOcrText.formula(token)


def _scale(text: str, topic: str) -> float:
    if topic == "surface-tension" and (_SCALE.search(text) or re.search(r"mN", text)):
        return 1e-3
    return 1.0


def _property_grid(text: str, topic: str) -> list[dict]:
    scale = _scale(text, topic)
    key = "surfaceTension" if topic == "surface-tension" else "thermalConductivity"
    composition = "molality" if re.search(r"mol\s*kg|molkg|m\s*\(mol", text, re.I) else "massPercent"
    single = re.search(
        r"at\s+([0-9]+(?:\.[0-9]+)?)\s*(?:\^?\s*\\circ\s*(?:\\text\{C\}|\{?C\}?)|°\s*C|C\b)",
        text,
        re.I,
    )
    if single and composition == "molality":
        return _molality_isotherm(text.splitlines(), float(single.group(1)), scale, key)
    header = _header_after(text.splitlines(), "temperature")
    if not header:
        return []
    return _rows(text.splitlines(), header, scale, key, "celsius", composition)


def _molality_isotherm(lines: list[str], celsius: float, scale: float, key: str) -> list[dict]:
    """Two-column m, γ tables printed at one temperature."""
    points: list[dict] = []
    for raw in lines:
        if re.search(r"[A-Za-z]", raw):
            continue
        values = SolutionOcrText.numbers(raw)
        if len(values) != 2:
            continue
        molality, value = values
        if not 0 <= molality <= 50:
            continue
        points.append({"molality": molality, "celsius": celsius, key: value * scale})
    return points


def _rows(
    lines: list[str],
    header: list[float],
    scale: float,
    key: str,
    axis: str,
    composition: str,
) -> list[dict]:
    points: list[dict] = []
    for raw in lines:
        if re.search(r"[A-Za-z]", raw):
            continue
        values = SolutionOcrText.numbers(raw)
        if len(values) != len(header) + 1:
            continue
        amount = values[0]
        if composition == "massPercent" and not 0 <= amount <= 100:
            continue
        if composition == "molality" and not 0 <= amount <= 50:
            continue
        for celsius, value in zip(header, values[1:]):
            points.append({composition: amount, axis: celsius, key: value * scale})
    return points


def _header_after(lines: list[str], label: str) -> list[float]:
    for index, raw in enumerate(lines):
        if label not in raw.lower():
            continue
        for offset in range(0, 3):
            if index + offset >= len(lines):
                break
            candidate = lines[index + offset]
            values = [
                value for value in SolutionOcrText.numbers(candidate)
                if 0 <= value <= 500
            ]
            # Drop a lone unit artifact such as m-1 → -1 already excluded; need ≥2 temps.
            if len(values) >= 2:
                return values
    return []
