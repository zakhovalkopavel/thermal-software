"""Parse A2 concentrative-properties OCR into water-salt-solution records.

Refs:
  [87] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from heat_treatment_data.registry_solutes import A2_PAGES, A2_SOLUTE_TOKENS, A2_T_K
from references import RefKey

_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")
_TOKEN = re.compile(r"\b(" + "|".join(re.escape(t) for t in A2_SOLUTE_TOKENS) + r")\b")
# Any inorganic/organic solute header in this handbook — clears current when not registry.
_SOLUTE_NAME = re.compile(
    r"^(?:Lithium|Sodium|Potassium|Calcium|Magnesium|Cesium|Ammonium|Barium|"
    r"Copper|Silver|Strontium|Zinc|Ferric|Acetic|Acetone|Ammonia|Citric|"
    r"Ethanol|Ethylene|Formic|D-Fructose|D-Glucose|Glycerol|Hydrochloric|"
    r"Lactic|Lactose|Maltose|Manganese|D-Mannitol|Methanol|Nitric|Oxalic|"
    r"Phosphoric|1-Propanol|2-Propanol|Sucrose|Sulfuric|Trichloroacetic|"
    r"Tris|Urea)\b",
    re.I,
)
_OTHER_FORMULA = re.compile(
    r"\b(?:LiCl|KOH|CsCl|MgSO4|Na2SO4|Na3PO4|KHCO3|KBr|KI|AgNO3|"
    r"BaCl2|SrCl2|ZnSO4|CuSO4|NH4Cl|HCl|H2SO4|HNO3|H3PO4)\b"
)
# English name on the same line as the first Mass% row (formula may appear later).
_NAME_TO_SOLUTE: dict[str, str] = {
    "calcium chloride": "CaCl2",
    "magnesium chloride": "MgCl2",
    "potassium carbonate": "K2CO3",
    "potassium chloride": "KCl",
    "potassium nitrate": "KNO3",
    "sodium carbonate": "Na2CO3",
    "sodium chloride": "NaCl",
    "sodium hydroxide": "NaOH",
    "sodium nitrate": "NaNO3",
}


@dataclass(frozen=True)
class WaterSaltSolutionRecord:
    """One promoted water-salt-solution cell (before table grouping)."""

    id: str
    quenchant: str
    property: str
    T: float
    concentration: float
    value: float
    unit: str
    page: int


def _read_page(ocr_dir: Path, page: int) -> str:
    path = ocr_dir / f"page-{page:04d}.txt"
    if not path.is_file():
        raise FileNotFoundError(f"missing A2 OCR dump: {path}")
    return path.read_text(encoding="utf-8")


def _detect_solute(line: str) -> str | None:
    match = _TOKEN.search(line)
    if match:
        return A2_SOLUTE_TOKENS[match.group(1)]
    lower = line.lower()
    for name, formula in _NAME_TO_SOLUTE.items():
        if lower.startswith(name):
            return formula
    return None


def _parse_numeric_tail(line: str) -> list[float] | None:
    """Return Mass%, m, c, ρ, n[, Δ][, η] floats after stripping solute words."""
    cleaned = _TOKEN.sub(" ", line)
    cleaned = re.sub(r"[A-Za-zА-Яа-я()]+", " ", cleaned)
    nums = [float(x) for x in _NUM.findall(cleaned)]
    if len(nums) < 5:
        return None
    return nums


def _points_from_nums(
    solute: str,
    nums: list[float],
    page: int,
) -> list[WaterSaltSolutionRecord]:
    mass_pct = nums[0]
    rho_gcm3 = nums[3]
    w = mass_pct / 100.0
    w_tag = f"{w:.4f}".rstrip("0").rstrip(".")
    out: list[WaterSaltSolutionRecord] = []

    def add(prop: str, value: float, unit: str) -> None:
        out.append(
            WaterSaltSolutionRecord(
                id=f"a2-{solute.lower()}-{prop}-w{w_tag}".replace("(", "").replace(")", ""),
                quenchant=solute,
                property=prop,
                T=A2_T_K,
                concentration=w,
                value=value,
                unit=unit,
                page=page,
            )
        )

    add("density", rho_gcm3 * 1000.0, "kg/m3")
    if len(nums) >= 7:
        add("freezingPointDepression", nums[5], "K")
        add("viscosity", nums[6] * 1e-3, "Pa·s")
    elif len(nums) == 6:
        # Handbook leaves Δ blank → last column is viscosity.
        add("viscosity", nums[5] * 1e-3, "Pa·s")
    return out


def parse_a2_ocr(ocr_dir: Path) -> list[WaterSaltSolutionRecord]:
    """Parse A2 pages in order; skip non-registry solutes; never invent cells."""
    current: str | None = None
    prev_mass: float | None = None
    # (solute, mass%) → preferred record list (favor fuller rows, then later).
    buckets: dict[tuple[str, float], list[WaterSaltSolutionRecord]] = {}
    col_count: dict[tuple[str, float], int] = {}

    for page in A2_PAGES:
        text = _read_page(ocr_dir, page)
        for raw in text.splitlines():
            line = raw.strip()
            if not line or line.startswith("Solute") or "CONCENTRATIVE" in line:
                continue
            detected = _detect_solute(line)
            if detected is not None:
                current = detected
            elif _OTHER_FORMULA.search(line) or _SOLUTE_NAME.match(line):
                # Different solute (not in SOLUTION_REGISTRY) — stop attributing rows.
                current = None
                prev_mass = None
            if current is None:
                continue
            nums = _parse_numeric_tail(line)
            if nums is None:
                continue
            mass_pct = nums[0]
            if (
                prev_mass is not None
                and mass_pct < 5.0
                and prev_mass >= 10.0
                and mass_pct < prev_mass * 0.5
            ):
                # Table restart for same solute (e.g. NaOH block on p22).
                keys = [k for k in buckets if k[0] == current]
                for key in keys:
                    del buckets[key]
                    col_count.pop(key, None)
            prev_mass = mass_pct
            records = _points_from_nums(current, nums, page)
            key = (current, mass_pct)
            n_cols = len(nums)
            if key not in buckets or n_cols >= col_count.get(key, 0):
                buckets[key] = records
                col_count[key] = n_cols

    out: list[WaterSaltSolutionRecord] = []
    for records in buckets.values():
        out.extend(records)
    out.sort(key=lambda r: (r.quenchant, r.property, r.concentration))
    return out


def group_by_salt(records: list[WaterSaltSolutionRecord]) -> list[dict]:
    """One ``water-salt-solution`` document per salt (table rows by concentration)."""
    by_salt: dict[str, list[WaterSaltSolutionRecord]] = {}
    for rec in records:
        by_salt.setdefault(rec.quenchant, []).append(rec)
    out: list[dict] = []
    for solute in sorted(by_salt):
        by_conc: dict[float, dict[str, WaterSaltSolutionRecord]] = {}
        for rec in by_salt[solute]:
            by_conc.setdefault(rec.concentration, {})[rec.property] = rec
        concs = sorted(by_conc)
        pages = {rec.page for cells in by_conc.values() for rec in cells.values()}
        temps = {rec.T for cells in by_conc.values() for rec in cells.values()}
        uniform_t = len(temps) == 1
        uniform_page = len(pages) == 1
        units: dict[str, str] = {}
        for cells in by_conc.values():
            for prop, rec in cells.items():
                units[prop] = rec.unit
        basis: dict = {"ref": RefKey.ConcentrativePropertiesHandbook.value}
        if uniform_page:
            basis["page"] = next(iter(pages))
        doc: dict = {
            "format": {"id": "water-salt-solution", "version": 1},
            "id": f"a2-{solute.lower()}",
            "quenchant": solute,
            "confidence": "measured",
            "basis": basis,
            "units": dict(sorted(units.items())),
            "rows": [],
        }
        if uniform_t:
            doc["T"] = next(iter(temps))
        for w in concs:
            cells = by_conc[w]
            row: dict = {"concentration": w}
            for prop in sorted(cells):
                row[prop] = cells[prop].value
            if not uniform_t:
                row["T"] = next(iter({c.T for c in cells.values()}))
            if not uniform_page:
                row["page"] = next(iter({c.page for c in cells.values()}))
            doc["rows"].append(row)
        out.append(doc)
    return out
