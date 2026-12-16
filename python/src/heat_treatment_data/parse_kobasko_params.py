"""Parse Kobasko B6 / B8 printed tables into model-parameter (+ cooling-time) records.

Refs:
  [89] KobaskoHtFundamentals
  [90] Kobasko2022Contemporary
  [87] FrenchHamill1929  (B6 Table 2 cites French sphere times)
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from heat_treatment_data.parse_french_hamill import CoolingTimeTableRecord
from references import RefKey

_NUM = re.compile(r"[-+]?\d+(?:,\d{3})*(?:\.\d+)?")


@dataclass(frozen=True)
class ModelParameterTable:
    """One printed parameter table (promoted as a single JSON file)."""

    parameter: str
    quenchant_class: str
    conditions: str
    page: int
    ref: str
    units: dict[str, str]
    rows: list[dict]
    label: str
    # Source LaTeX equations from OCR (boiling-window / theory constants).
    equations: tuple[dict[str, str], ...] = ()
    confidence: str = "measured"
    # Axis-calibration uncertainty for digitised plots (same units as ``units``).
    calibration_error: dict[str, float] | None = None


def _read(ocr_dir: Path, page: int) -> str:
    path = ocr_dir / f"page-{page:04d}.txt"
    if not path.is_file():
        raise FileNotFoundError(path)
    return path.read_text(encoding="utf-8")


def _floats(line: str) -> list[float]:
    return [float(x.replace(",", "")) for x in _NUM.findall(line)]


def table_to_json(table: ModelParameterTable) -> dict:
    out: dict = {
        "format": {"id": "quenchant-model-parameter", "version": 1},
        "id": table.parameter,
        "parameter": table.parameter,
        "quenchantClass": table.quenchant_class,
        "conditions": table.conditions,
        "confidence": table.confidence,
        "basis": {"ref": table.ref, "page": table.page},
        "units": table.units,
        "rows": table.rows,
    }
    if table.equations:
        out["equations"] = list(table.equations)
    if table.calibration_error:
        out["calibrationError"] = dict(table.calibration_error)
    return out


def parse_b6_table1_htc_ratio(ocr_dir: Path) -> list[ModelParameterTable]:
    """Table 1 (p4): α_real/α_eff versus bath temperature."""
    text = _read(ocr_dir, 4)
    temps: list[float] = []
    ratios: list[float] = []
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("Temperature T_m"):
            temps = _floats(line)
        if line.startswith("\\alpha") or "alpha" in line.lower() and "real" in line.lower():
            if "%" in line:
                continue
            ratios = _floats(line)
    if not temps or len(temps) != len(ratios):
        for raw in text.splitlines():
            nums = _floats(raw)
            if len(nums) == 8 and nums[0] == 15.0:
                temps = nums
            if len(nums) == 8 and 7.0 < nums[0] < 8.0:
                ratios = nums
    if len(temps) != len(ratios) or not temps:
        raise ValueError("B6 Table 1: could not align T_m and ratio rows")
    rows = [
        {"T_bath": t + 273.15, "ratio": r}
        for t, r in zip(temps, ratios, strict=True)
    ]
    return [
        ModelParameterTable(
            parameter="htc_real_to_effective_ratio",
            quenchant_class="water",
            conditions="water; α_real/α_eff vs bath temperature (Table 1)",
            page=4,
            ref=RefKey.KobaskoHtFundamentals.value,
            units={"T_bath": "K", "ratio": "1"},
            rows=rows,
            label="B6 Table 1 HTC ratio",
        )
    ]


def parse_b6_table6_kf(ocr_dir: Path) -> list[ModelParameterTable]:
    """Table 6 (p12): form coefficients k_F."""
    text = _read(ocr_dir, 12)
    forms: list[tuple[str, float]] = []
    mapping = {
        "Slab": "slab",
        "Cylinder Z = D": "cylinder-z-eq-d",
        "Cylinder": "cylinder",
        "Sphere": "sphere",
        "Cube": "cube",
    }
    for raw in text.splitlines():
        line = raw.strip()
        for label, slug in mapping.items():
            if line.startswith(label):
                nums = _floats(line)
                if nums:
                    forms.append((slug, nums[0]))
                break
    if not forms:
        raise ValueError("B6 Table 6: no k_F rows parsed")
    rows = [{"form": slug, "kF": kf} for slug, kf in forms]
    rows.sort(key=lambda r: str(r["form"]))
    return [
        ModelParameterTable(
            parameter="shape_factor",
            quenchant_class="general",
            conditions="dimensionless form coefficient k_F (Table 6)",
            page=12,
            ref=RefKey.KobaskoHtFundamentals.value,
            units={"kF": "1"},
            rows=rows,
            label="B6 Table 6 k_F",
        )
    ]


def parse_b6_table7_htc(ocr_dir: Path) -> list[ModelParameterTable]:
    """Table 7 (p13): Tolubinsky / Shekriladze / average HTC vs bath T."""
    text = _read(ocr_dir, 13)
    rows: list[dict] = []
    for raw in text.splitlines():
        nums = _floats(raw)
        if len(nums) == 4 and nums[0] in {10.0, 20.0, 40.0, 60.0} and nums[1] > 1000:
            rows.append(
                {
                    "T_bath": nums[0] + 273.15,
                    "tolubinsky": nums[1],
                    "shekriladze": nums[2],
                    "average": nums[3],
                }
            )
    if not rows:
        raise ValueError("B6 Table 7: no HTC rows parsed")
    rows.sort(key=lambda r: float(r["T_bath"]))
    return [
        ModelParameterTable(
            parameter="htc_bath_temperature",
            quenchant_class="water-salt-solution",
            conditions="nucleate boiling HTC at q=15 MW/m² (Table 7)",
            page=13,
            ref=RefKey.KobaskoHtFundamentals.value,
            units={
                "T_bath": "K",
                "tolubinsky": "W/(m2·K)",
                "shekriladze": "W/(m2·K)",
                "average": "W/(m2·K)",
            },
            rows=rows,
            label="B6 Table 7 HTC",
        )
    ]


def parse_b6_table2_french_spheres(ocr_dir: Path) -> list[CoolingTimeTableRecord]:
    """Table 2 (p5): French sphere surface cooling times in 5% NaOH at 20 °C."""
    text = _read(ocr_dir, 5)
    targets = (700, 600, 500, 400, 300, 250, 200, 150)
    out: list[CoolingTimeTableRecord] = []
    size_map = {
        "0.25": (0.00635, "6.35mm"),
        "0.5": (0.0127, "12.7mm"),
        "4.75": (0.1206, "120.6mm"),
    }
    for raw in text.splitlines():
        line = raw.strip()
        for inch, (diameter, tag) in size_map.items():
            if line.startswith(inch) or f'({tag.replace("mm", "")}' in line:
                nums = _floats(line)
                # inch, mm?, then 8 times — take last 8
                times = nums[-8:]
                if len(times) < 8:
                    continue
                out.append(
                    CoolingTimeTableRecord(
                        id=f"b6-french-sphere-{tag}-surface",
                        quenchant="5 per cent NaOH",
                        bath_temperature=293.15,
                        agitation="0.914 m/s",
                        probe={
                            "material": "steel sphere",
                            "diameter": diameter,
                            "length": diameter,
                        },
                        initial_temperature=875.0 + 273.15,
                        rows=[
                            {
                                "position": "surface",
                                "targetTemperature": t + 273.15,
                                "time": times[i],
                            }
                            for i, t in enumerate(targets)
                        ],
                        page=5,
                        ref=RefKey.KobaskoHtFundamentals.value,
                        label=f"B6 Table 2 French sphere {tag}",
                    )
                )
                break
    if len(out) < 3:
        raise ValueError(f"B6 Table 2: expected 3 sphere sizes, got {len(out)}")
    return out


def parse_b8_omega_bi(ocr_dir: Path) -> list[ModelParameterTable]:
    """B8 contemporary Table 2: Ω versus Bi (two Bi–Ω pairs per line)."""
    text = _read(ocr_dir, 3)
    in_table = False
    by_bi: dict[float, float] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if re.search(r"Bi\s+.*\\?bar\{?\\?Omega\}?|Bi\s+.*Omega", line, re.I):
            if line.lower().startswith("table"):
                continue
            in_table = True
            continue
        if not in_table:
            continue
        nums = _floats(line)
        if len(nums) == 4 and nums[0] <= 12 and nums[2] <= 12:
            by_bi[nums[0]] = nums[1]
            by_bi[nums[2]] = nums[3]
        elif len(nums) == 2 and nums[0] <= 12 and nums[1] < 10:
            by_bi[nums[0]] = nums[1]
        elif nums and in_table:
            # Left the numeric table block.
            break
    if len(by_bi) < 10:
        raise ValueError(f"B8 Ω(Bi): expected ≥10 points, got {len(by_bi)}")
    rows = [{"Bi": bi, "omega": by_bi[bi]} for bi in sorted(by_bi)]
    return [
        ModelParameterTable(
            parameter="omega_bi",
            quenchant_class="general",
            conditions="normal pressure; Ω vs convective Bi (Table 2)",
            page=3,
            ref=RefKey.Kobasko2022Contemporary.value,
            units={"Bi": "1", "omega": "1"},
            rows=rows,
            label="B8 Table 2 Ω(Bi)",
        )
    ]
