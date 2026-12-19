"""heat_treatment_data.parse_laliberte_density — text-layer extract.

The Laliberté and Cooper 2004 density supporting information is a born-digital
spreadsheet print. ``pdftotext -bbox-layout`` keeps every residual-statistic
row. Surya drops the short rows under ``Average Res``, so this file is the
explicit text-layer exception for this PDF. The JSON is the report.
``LaliberteDensityDataset`` writes one ``solution-density-dataset`` per solute.

Refs:
  [96] LaliberteCooper2004
"""

from __future__ import annotations

import html
import re
import subprocess
from pathlib import Path
from typing import Any

from references import RefKey

Y_JOIN_PT = 1.5
TITLE_RE = re.compile(r"Density of (?:an )?aq(?:u)?eous solutions? of (.+)$")
CITE_RE = re.compile(r"\((\d+)\)\s*(.*)$")
EXCEL_ERROR_RE = re.compile(r"#(?:DIV/0!|VALUE!|REF!|N/A|NUM!|NAME\?|NULL!)")
FOOTER_RE = re.compile(r"\d{1,2}/\d{1,2}/\d{4}\s+Page\s+\d+")
WORD_RE = re.compile(
    r'<word xMin="([^"]+)" yMin="([^"]+)" xMax="([^"]+)" yMax="([^"]+)">([^<]*)</word>'
)
PAGE_RE = re.compile(r"<page\b[^>]*>(.*?)</page>", re.S)

COLUMN_KEYS = (
    "molality",
    "molarity",
    "temperatureC",
    "massFraction",
    "densityKgM3",
    "ref",
    "apparentVolumeExpM3Kg",
    "apparentVolumeCalcM3Kg",
    "densityCalcKgM3",
    "densityResidualKgM3",
    "apparentVolumeResidualM3Kg",
    "densityResidualSquare",
    "inconsistentDensity",
    "inconsistentApparentVolume",
    "apparentMolalVolumeCm3Mol",
    "deltaDensity",
    "waterDensityKgM3",
)
COEFFICIENT_KEYS = {"c0": "c0", "c1": "c1", "c2": "c2", "c3": "c3", "c4": "c4"}
RANGE_KEYS = {
    "Min T": "temperatureMinC",
    "Max T": "temperatureMaxC",
    "Min w": "massFractionMin",
    "Max w": "massFractionMax",
}

Word = tuple[float, float, str]
Line = list[Word]
Page = list[Line]


def parse_laliberte_density(pdf: Path) -> dict[str, Any]:
    """Read one supporting-information PDF into solute records."""
    if not pdf.is_file():
        raise FileNotFoundError(pdf)
    return parse_laliberte_pages(_load_pages(pdf), source=str(pdf))


def parse_laliberte_pages(pages: list[Page], *, source: str) -> dict[str, Any]:
    """Assemble solute records from word lines (one page, top to bottom)."""
    solutes: list[dict[str, Any]] = []
    warnings: list[str] = []
    salt: dict[str, Any] | None = None
    anchors: list[tuple[str, float]] | None = None
    open_ref: dict[str, str] | None = None

    def close_ref() -> None:
        nonlocal open_ref
        if salt is not None and open_ref is not None:
            salt["references"].append(open_ref)
        open_ref = None

    def finish() -> None:
        nonlocal salt, anchors
        close_ref()
        if salt is None:
            return
        _check_salt(salt, warnings)
        solutes.append(salt)
        salt = None
        anchors = None

    for page_no, lines in enumerate(pages, start=1):
        for line in lines:
            text = " ".join(token for *_, token in line).strip()
            if not text or FOOTER_RE.match(text) or _is_sheet_banner(text):
                continue
            title = TITLE_RE.search(text)
            if title:
                finish()
                salt = _new_salt(title.group(1).strip(), page_no)
                anchors = None
                continue
            if salt is None:
                continue
            if "molality" in text and "molarity" in text:
                close_ref()
                found = _header_anchors(line)
                if found is None:
                    warnings.append(f"{salt['solute']} p{page_no}: header columns incomplete")
                else:
                    anchors = found
                if page_no not in salt["pages"]:
                    salt["pages"].append(page_no)
                continue
            if text.startswith("Curve fit"):
                salt["equation"] = text
                continue
            if text.startswith("Inconsistent data not used"):
                continue
            if _is_data_row(text):
                if anchors is None:
                    warnings.append(f"{salt['solute']} p{page_no}: data row before a header")
                    continue
                point = _point(line, anchors)
                salt["points"].append(point)
                if page_no not in salt["pages"]:
                    salt["pages"].append(page_no)
                continue
            if _is_citation(text):
                close_ref()
                match = CITE_RE.search(text)
                if match is None:
                    continue
                open_ref = {"number": match.group(1), "text": match.group(2).strip()}
                continue
            if _store_labeled_number(salt, text, line[0][0]):
                if page_no not in salt["pages"]:
                    salt["pages"].append(page_no)
                continue
            if open_ref is not None and re.search(r"[A-Za-z]", text):
                open_ref["text"] = f"{open_ref['text']} {text}".strip()

    finish()
    return {
        "source": source,
        "ref": RefKey.LaliberteCooper2004.value,
        "method": "pdftotext-bbox-layout",
        "soluteCount": len(solutes),
        "pointCount": sum(len(item["points"]) for item in solutes),
        "warnings": warnings,
        "solutes": solutes,
    }


def _load_pages(pdf: Path) -> list[Page]:
    xml = subprocess.check_output(
        ["pdftotext", "-bbox-layout", str(pdf), "-"],
        text=True,
    )
    pages: list[Page] = []
    for body in PAGE_RE.findall(xml):
        words: list[tuple[float, float, str]] = []
        for x_min, y_min, x_max, _y_max, raw in WORD_RE.findall(body):
            token = html.unescape(raw).strip()
            if token:
                words.append((float(y_min), float(x_min), float(x_max), token))
        pages.append(_cluster_lines(words))
    return pages


def _cluster_lines(words: list[tuple[float, float, float, str]]) -> Page:
    words.sort(key=lambda item: (item[0], item[1]))
    groups: list[list[tuple[float, float, float, str]]] = []
    for word in words:
        if groups and word[0] - groups[-1][0][0] <= Y_JOIN_PT:
            groups[-1].append(word)
        else:
            groups.append([word])
    lines: Page = []
    for group in groups:
        group.sort(key=lambda item: item[1])
        lines.append([(x_min, x_max, token) for _y, x_min, x_max, token in group])
    return lines


def _new_salt(solute: str, page_no: int) -> dict[str, Any]:
    return {
        "solute": solute,
        "pages": [page_no],
        "equation": "",
        "coefficients": {},
        "validRange": {},
        "statistics": {},
        "references": [],
        "points": [],
    }


def _header_anchors(line: Line) -> list[tuple[str, float]] | None:
    density_names = (
        "densityKgM3",
        "densityCalcKgM3",
        "densityResidualKgM3",
        "waterDensityKgM3",
    )
    volume_names = (
        "apparentVolumeExpM3Kg",
        "apparentVolumeCalcM3Kg",
        "apparentVolumeResidualM3Kg",
        "apparentMolalVolumeCm3Mol",
    )
    flag_names = ("inconsistentDensity", "inconsistentApparentVolume")
    anchors: list[tuple[str, float]] = []
    density_i = 0
    volume_i = 0
    flag_i = 0
    for x_min, _x_max, token in line:
        name: str | None = None
        if token == "molality":
            name = "molality"
        elif token == "molarity":
            name = "molarity"
        elif token == "t":
            name = "temperatureC"
        elif token == "mass":
            name = "massFraction"
        elif token == "Density":
            if density_i >= len(density_names):
                return None
            name = density_names[density_i]
            density_i += 1
        elif token == "Ref":
            name = "ref"
        elif token == "App":
            if volume_i >= len(volume_names):
                name = f"apparentVolumeExtra{volume_i}"
            else:
                name = volume_names[volume_i]
            volume_i += 1
        elif token == "Square":
            name = "densityResidualSquare"
        elif token == "Inconsistent":
            if flag_i >= len(flag_names):
                return None
            name = flag_names[flag_i]
            flag_i += 1
        elif token.lower() == "delta":
            name = "deltaDensity"
        elif token in {"Relative", "relative", "(Relative"}:
            name = "relativeDensity"
        elif token in {"(Dens", "(rhor-1)*10^4"}:
            name = "relativeDensityResidual"
        elif token == "1000*(RD-1)":
            name = "relativeDensityMilli"
        elif token == "Apparent":
            name = "apparentMolarVolume"
        elif token in {"molal", "Molal"}:
            name = "apparentMolalVolumeCm3Mol"
        elif token == "Normality":
            name = "normality"
        elif token == "Molar":
            name = "molarRatio"
        elif token == "wt":
            name = "massPercent"
        elif token == "g":
            name = "gramsPerLitre"
        if name is not None and any(existing == name for existing, _x in anchors):
            name = None
        if name is not None:
            anchors.append((name, x_min))
    if density_i < 4 or volume_i < 3 or flag_i < 2 or len(anchors) != len({name for name, _x in anchors}):
        return None
    return anchors


def _point(line: Line, anchors: list[tuple[str, float]]) -> dict[str, Any]:
    buckets: dict[str, list[str]] = {name: [] for name, _x in anchors}
    for _x_min, x_max, token in line:
        buckets[_column_of(x_max, anchors)].append(token)
    point: dict[str, Any] = {"usedInFit": True, "overflow": []}
    for key in [name for name, _x in anchors]:
        raw = " ".join(buckets[key]).strip()
        if not raw:
            continue
        if set(raw) <= {"#"} or EXCEL_ERROR_RE.fullmatch(raw):
            point["overflow"].append(key)
            continue
        if key not in {"ref", "inconsistentDensity", "inconsistentApparentVolume"}:
            try:
                point[key] = float(raw)
            except ValueError as exc:
                joined = " ".join(token for *_, token in line)
                raise ValueError(f"{key}={raw!r} in {joined!r}") from exc
        elif key == "ref":
            match = re.search(r"\d+", raw)
            point[key] = match.group(0) if match else raw
        else:
            point[key] = raw
    if point.get("inconsistentDensity") == "!" or point.get("inconsistentApparentVolume") == "!":
        point["usedInFit"] = False
    if not point["overflow"]:
        del point["overflow"]
    return point


def _column_of(x_max: float, anchors: list[tuple[str, float]]) -> str:
    """Right-aligned sheet cells: the column is the last header that starts at or before the glyph."""
    chosen = anchors[0][0]
    for name, anchor_x in anchors:
        if anchor_x <= x_max + 0.6:
            chosen = name
        else:
            break
    return chosen


def _store_labeled_number(salt: dict[str, Any], text: str, first_x: float) -> bool:
    for label, key in COEFFICIENT_KEYS.items():
        value = _single_value(text, label)
        if value is not None:
            salt["coefficients"][key] = value
            return True
    for label, key in RANGE_KEYS.items():
        value = _single_value(text, label)
        if value is not None:
            salt["validRange"][key] = value
            return True
    if text.startswith("Average Res"):
        numbers = _floats(text)
        if len(numbers) >= 3:
            salt["statistics"]["averageDensityResidualKgM3"] = numbers[0]
            salt["statistics"]["averageApparentVolumeResidualM3Kg"] = numbers[1]
            salt["statistics"]["sumChiSquare"] = numbers[2]
            return True
    if text.startswith("Std dev Res"):
        numbers = _floats(text)
        if len(numbers) >= 2:
            salt["statistics"]["stdDensityResidualKgM3"] = numbers[0]
            salt["statistics"]["stdApparentVolumeResidualM3Kg"] = numbers[1]
            return True
    if text.startswith("Avg - 4std") or text.startswith("Avg + 4std"):
        numbers = _floats(text)
        prefix = "minus" if text.startswith("Avg -") else "plus"
        if len(numbers) >= 2:
            salt["statistics"][f"average{prefix.title()}4StdDensityResidualKgM3"] = numbers[0]
            salt["statistics"][f"average{prefix.title()}4StdApparentVolumeResidualM3Kg"] = numbers[1]
            return True
    if first_x > 120 or not re.search(r"[A-Za-z]", text):
        return False
    numbers = _floats(text)
    if len(numbers) != 1:
        return False
    label = text[: text.rfind(_float_tokens(text)[-1])].strip()
    if not label:
        return False
    salt["statistics"][label] = numbers[0]
    return True


def _single_value(text: str, label: str) -> float | None:
    if not text.startswith(label + " ") and text != label:
        return None
    numbers = _floats(text)
    if len(numbers) != 1:
        return None
    return numbers[0]


def _check_salt(salt: dict[str, Any], warnings: list[str]) -> None:
    solute = salt["solute"]
    if set(salt["coefficients"]) != set(COEFFICIENT_KEYS):
        warnings.append(f"{solute}: coefficients {sorted(salt['coefficients'])}")
    if set(salt["validRange"]) != set(RANGE_KEYS.values()):
        warnings.append(f"{solute}: range {sorted(salt['validRange'])}")
    printed = len(salt["points"])
    declared_used = _stat_prefix(salt, "No of points")
    declared_excluded = _stat_prefix(salt, "No of inconsistent")
    if declared_used is None:
        warnings.append(f"{solute}: fit summary has no point count")
        return
    declared = int(declared_used + (declared_excluded or 0))
    # Rows under "Inconsistent data not used" often outnumber "No of inconsistent".
    salt["statistics"]["printedRows"] = printed
    salt["statistics"]["declaredRows"] = declared


def _stat_prefix(salt: dict[str, Any], prefix: str) -> float | None:
    for key, value in salt["statistics"].items():
        if key.startswith(prefix):
            return float(value)
    return None


def _is_sheet_banner(text: str) -> bool:
    return ".xls" in text and "aqueous" not in text


def _is_data_row(text: str) -> bool:
    """A measurement row is a parenthetical source id plus numbers and no words."""
    text = EXCEL_ERROR_RE.sub(" ", text)
    if CITE_RE.search(text) is None:
        return False
    if re.search(r"[A-Za-z]", _without_exponents(text)) is not None:
        return False
    return len(_floats(text)) >= 5


def _is_citation(text: str) -> bool:
    return CITE_RE.search(text) is not None and re.search(r"[A-Za-z]", text) is not None


def _without_exponents(text: str) -> str:
    return re.sub(r"\d+(?:\.\d+)?[eE][+-]?\d+", "0", text)


def _floats(text: str) -> list[float]:
    return [float(token) for token in _float_tokens(text)]


def _float_tokens(text: str) -> list[str]:
    return re.findall(
        r"(?<![A-Za-z0-9.])[-+]?(?:\d+\.\d+|\d+)(?:[eE][-+]?\d+)?(?![A-Za-z])",
        text,
    )
