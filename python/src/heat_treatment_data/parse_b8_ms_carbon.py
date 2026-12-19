"""Parse B8 powder Table V: Ms versus carbon content.

Refs:
  [95] Kobasko2022Powder
"""

from __future__ import annotations

import re
from pathlib import Path

from heat_treatment_data.parse_kobasko_params import ModelParameterTable
from references import RefKey

_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")


def parse_b8_ms_carbon(ocr_dir: Path) -> list[ModelParameterTable]:
    """Return Ms(C) rows from Table V on page 7 (powder materials)."""
    page = ocr_dir / "page-0007.txt"
    if not page.is_file():
        raise FileNotFoundError(page)
    text = page.read_text(encoding="utf-8")
    if "TABLE V" not in text.upper() and "Table V" not in text:
        raise ValueError("B8 powder page 7: TABLE V caption not found in OCR")

    carbon: list[float] = []
    ms: list[float] = []
    in_table = False
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        upper = line.upper()
        if "TABLE V" in upper:
            in_table = True
            continue
        if not in_table:
            continue
        # Leave the table once a prose sentence starts after the two data rows.
        if carbon and ms and not re.match(r"^(carbon|m_?s)\b", line, re.I):
            break
        lower = line.lower()
        if lower.startswith("carbon") and (
            "% wt" in lower or "%wt" in lower or "wt" in lower
        ):
            carbon = [float(x) for x in _NUM.findall(line)]
            continue
        # Data row only: "M_s, °C 250 215 …" — not prose mentioning M_s.
        if re.match(r"^m_?s\b", lower) or re.match(r"^m\s*s\b", lower):
            nums = [float(x) for x in _NUM.findall(line)]
            if len(nums) >= 4:
                ms = nums

    if len(carbon) < 2 or len(ms) < 2:
        raise ValueError(
            f"B8 powder Table V: expected carbon and Ms rows, got "
            f"carbon={carbon!r} ms={ms!r}"
        )
    if len(carbon) != len(ms):
        raise ValueError(
            f"B8 powder Table V: column mismatch carbon={carbon!r} ms={ms!r}"
        )

    rows = [
        {"carbonMassFraction": round(c / 100.0, 4), "ms": t}
        for c, t in zip(carbon, ms, strict=True)
    ]
    return [
        ModelParameterTable(
            parameter="ms_carbon",
            quenchant_class="powder-material",
            conditions=(
                "Table V martensite start temperature Ms versus carbon content "
                "in powder material"
            ),
            page=7,
            ref=RefKey.Kobasko2022Powder.value,
            units={"carbonMassFraction": "1", "ms": "degC"},
            rows=rows,
            label="B8 Table V Ms vs carbon",
            confidence="measured",
        )
    ]
