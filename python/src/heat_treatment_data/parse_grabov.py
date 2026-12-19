"""Parse Grabov Table 2 cooling interval times into cooling-time tables.

Refs:
  [88] Grabov2014
"""

from __future__ import annotations

import re
from pathlib import Path

from heat_treatment_data.parse_french_hamill import CoolingTimeTableRecord
from references import RefKey

_NUM = re.compile(r"[-+]?\d+(?:[.,]\d+)?")

# Media label prefixes as they appear in OCR (Russian).
_MEDIA = (
    ("Геоминеральный раствор №1 с ингибитором", "geom-brine-1-inhibitor"),
    ("Геоминеральный р-р № 1 с ингибитором", "geom-brine-1-inhibitor"),
    ("Геоминеральный раствор №1", "geom-brine-1"),
    ("Геоминеральный раствор №2", "geom-brine-2"),
    ("Вода", "water"),
    ("Солевой раствор NaCl", "NaCl-10pct"),
    ("10% р-р NaCl", "NaCl-10pct"),
)


def _slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")[:96]


def _floats(line: str) -> list[float]:
    return [float(x.replace(",", ".")) for x in _NUM.findall(line)]


def parse_grabov(ocr_dir: Path) -> list[CoolingTimeTableRecord]:
    """Table 2 (p4): cumulative times to 600/400/200 °C from interval τ columns."""
    path = ocr_dir / "page-0004.txt"
    if not path.is_file():
        raise FileNotFoundError(path)
    out: list[CoolingTimeTableRecord] = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("1 2 3"):
            continue
        media_id = None
        quenchant = None
        for prefix, mid in _MEDIA:
            if prefix in line:
                media_id = mid
                quenchant = mid
                break
        if media_id is None:
            continue
        nums = _floats(line)
        # Expect at least the three interval times at the start of the numeric block.
        if len(nums) < 3:
            continue
        t850_600, t600_400, t400_200 = nums[0], nums[1], nums[2]
        rows = [
            {
                "position": "center",
                "targetTemperature": 600.0 + 273.15,
                "time": t850_600,
            },
            {
                "position": "center",
                "targetTemperature": 400.0 + 273.15,
                "time": t850_600 + t600_400,
            },
            {
                "position": "center",
                "targetTemperature": 200.0 + 273.15,
                "time": t850_600 + t600_400 + t400_200,
            },
        ]
        out.append(
            CoolingTimeTableRecord(
                id=_slug(f"b11-{media_id}-center"),
                quenchant=quenchant or media_id,
                bath_temperature=292.15,  # 18–20 °C mid
                agitation=(
                    "still bath ~2 L, 18–20 °C; probe size not stated in OCR "
                    "(Inconel 600 cylinder)"
                ),
                probe={"material": "Inconel 600", "diameter": 0.0, "length": 0.0},
                initial_temperature=850.0 + 273.15,
                rows=rows,
                page=4,
                ref=RefKey.Grabov2014.value,
                label=f"Grabov Table 2 {media_id}",
            )
        )
    return out
