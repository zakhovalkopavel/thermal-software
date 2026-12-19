"""Parse French & Hamill Table 2 / Table 3 into cooling-time tables.

Refs:
  [87] FrenchHamill1929
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from references import RefKey

_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")
_TABLE2_TARGETS_C = (800, 700, 600, 500, 400, 200)
_PROBE = {
    "material": "0.96C steel",
    "diameter": 0.0127,
    "length": 0.0508,
}
_AGITATION = "liquid motion 0.914 m/s (3 ft/s)"
_T0_K = 875.0 + 273.15


@dataclass(frozen=True)
class CoolingTimeTableRecord:
    id: str
    quenchant: str
    bath_temperature: float
    agitation: str
    probe: dict
    initial_temperature: float
    rows: list[dict]
    page: int
    ref: str
    label: str


def _read(ocr_dir: Path, page: int) -> str:
    path = ocr_dir / f"page-{page:04d}.txt"
    if not path.is_file():
        raise FileNotFoundError(path)
    return path.read_text(encoding="utf-8")


def _slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")[:96]


def _normalize_quenchant(name: str) -> str:
    name = re.sub(r"\s+", " ", name).strip(" .")
    name = (
        name.replace("No. 1 oil", "oil-1")
        .replace("No. 2 oil", "oil-2")
        .replace("No 2 oil", "oil-2")
    )
    if name.lower() == "water":
        return "water"
    return name


def _parse_at_line(line: str) -> tuple[str, float, list[float]] | None:
    m = re.match(
        r"^(?P<label>.+?)\s+at\s+(?P<t>\d+(?:\.\d+)?)\s*°?\s*C\.?",
        line,
        re.I,
    )
    if not m:
        return None
    nums = [float(x) for x in _NUM.findall(line)]
    if len(nums) < 2:
        return None
    return _normalize_quenchant(m.group("label")), float(m.group("t")), nums


def parse_french_hamill(ocr_dir: Path) -> list[CoolingTimeTableRecord]:
    """Parse Table 2 (p8) centre/surface blocks and Table 3 ranking (p16)."""
    out: list[CoolingTimeTableRecord] = []
    position = "center"
    for raw in _read(ocr_dir, 8).splitlines():
        line = raw.strip()
        upper = line.upper()
        if upper.startswith("AT CENTER"):
            position = "center"
            continue
        if upper.startswith("AT SURFACE"):
            position = "surface"
            continue
        parsed = _parse_at_line(line)
        if parsed is None:
            continue
        quenchant, bath_c, nums = parsed
        times = nums[-6:]
        if len(times) < 6:
            continue
        slug = _slug(f"b10-{quenchant}-{bath_c:g}c-{position}")
        out.append(
            CoolingTimeTableRecord(
                id=slug,
                quenchant=quenchant,
                bath_temperature=bath_c + 273.15,
                agitation=_AGITATION,
                probe=dict(_PROBE),
                initial_temperature=_T0_K,
                rows=[
                    {
                        "position": position,
                        "targetTemperature": tgt + 273.15,
                        "time": times[i],
                    }
                    for i, tgt in enumerate(_TABLE2_TARGETS_C)
                ],
                page=8,
                ref=RefKey.FrenchHamill1929.value,
                label=f"Table 2 {quenchant} {bath_c:g} °C {position}",
            )
        )

    for raw in _read(ocr_dir, 16).splitlines():
        line = raw.strip()
        if "RATES" in line.upper() or line.lower().startswith("liquid and"):
            continue
        parsed = _parse_at_line(line)
        if parsed is None:
            continue
        quenchant, bath_c, nums = parsed
        if len(nums) < 3:
            continue
        surf, cent = nums[-2], nums[-1]
        for position, time in (("surface", surf), ("center", cent)):
            slug = _slug(f"b10-t3-{quenchant}-{bath_c:g}c-{position}")
            out.append(
                CoolingTimeTableRecord(
                    id=slug,
                    quenchant=quenchant,
                    bath_temperature=bath_c + 273.15,
                    agitation=_AGITATION,
                    probe=dict(_PROBE),
                    initial_temperature=_T0_K,
                    rows=[
                        {
                            "position": position,
                            "targetTemperature": 200.0 + 273.15,
                            "time": time,
                        }
                    ],
                    page=16,
                    ref=RefKey.FrenchHamill1929.value,
                    label=f"Table 3 {quenchant} {bath_c:g} °C {position}",
                )
            )
    return out


def _concentration(quenchant: str) -> float | None:
    """Mass fraction when the quenchant label encodes it; else None."""
    name = quenchant.strip()
    lower = name.lower()
    if lower == "water":
        return 0.0
    m = re.match(r"(\d+(?:\.\d+)?)\s*per\s*cent\b", lower)
    if m:
        return float(m.group(1)) / 100.0
    m = re.search(r"(?i)(?:^|-)(\d+)\s*pct\b", name)
    if m:
        return float(m.group(1)) / 100.0
    return None


def group_by_quenchant(records: list[CoolingTimeTableRecord]) -> list[dict]:
    """One table-shaped ``quench-cooling-time-table`` document per quenchant."""
    by_key: dict[str, list[CoolingTimeTableRecord]] = {}
    for rec in records:
        by_key.setdefault(_slug(rec.quenchant), []).append(rec)
    out: list[dict] = []
    for key in sorted(by_key):
        recs = sorted(by_key[key], key=lambda r: r.id)
        out.append(_table_doc(key, recs))
    return out


def _table_doc(file_id: str, recs: list[CoolingTimeTableRecord]) -> dict:
    diameters = {float(r.probe.get("diameter", 0.0)) for r in recs}
    materials = {str(r.probe.get("material", "")) for r in recs}
    agitations = {r.agitation for r in recs}
    initials = {r.initial_temperature for r in recs}
    refs = {r.ref for r in recs}
    pages = {r.page for r in recs}
    concs = {_concentration(r.quenchant) for r in recs}
    multi_probe = len(diameters) > 1 or len(materials) > 1

    # Pivot surface/centre onto (bath, target[, diameter]).
    cells: dict[tuple, dict] = {}
    for rec in recs:
        conc = _concentration(rec.quenchant)
        diam = float(rec.probe.get("diameter", 0.0))
        for point in rec.rows:
            pivot = (
                rec.bath_temperature,
                float(point["targetTemperature"]),
                diam if multi_probe else 0.0,
            )
            row = cells.setdefault(
                pivot,
                {
                    "temperature": rec.bath_temperature,
                    "targetTemperature": float(point["targetTemperature"]),
                },
            )
            if conc is not None:
                row["concentration"] = conc
            if multi_probe:
                row["probeDiameter"] = diam
            pos = str(point["position"]).lower()
            if pos == "surface":
                row["timeSurface"] = float(point["time"])
            elif pos == "center":
                row["timeCenter"] = float(point["time"])
            if len(refs) > 1:
                # Mixed sources: provenance stays on the row.
                row["ref"] = rec.ref
                row["page"] = rec.page

    rows = sorted(
        cells.values(),
        key=lambda r: (
            float(r.get("concentration", -1.0)),
            float(r["temperature"]),
            float(r.get("probeDiameter", 0.0)),
            float(r["targetTemperature"]),
        ),
    )

    units: dict[str, str] = {
        "temperature": "K",
        "targetTemperature": "K",
        "timeSurface": "s",
        "timeCenter": "s",
    }
    if any(r.get("concentration") is not None for r in rows):
        units = {"concentration": "1", **units}
    if multi_probe:
        units["probeDiameter"] = "m"

    page_list = sorted(pages)
    doc: dict = {
        "format": {"id": "quench-cooling-time-table", "version": 1},
        "id": file_id,
        "quenchant": recs[0].quenchant,
        "confidence": "measured",
        "units": units,
        "rows": rows,
    }
    if len(concs) == 1 and next(iter(concs)) is not None:
        doc["concentration"] = next(iter(concs))
    if len(initials) == 1:
        doc["initialTemperature"] = next(iter(initials))
    if len(agitations) == 1:
        doc["agitation"] = next(iter(agitations))
    if not multi_probe:
        doc["probe"] = dict(recs[0].probe)
    if len(refs) == 1:
        basis: dict = {"ref": next(iter(refs))}
        if len(page_list) == 1:
            basis["page"] = page_list[0]
        elif page_list:
            basis["pages"] = page_list
        doc["basis"] = basis
    return doc
