"""Parse Conde 2014 SLE boundaries and VLE relative vapour pressure.

Coefficients come from Surya ``page-NNNN.txt``. The VLE powers are the ones
printed on the page image: the OCR math block dropped the carets.

Refs:
  [92] Conde2014
"""

from __future__ import annotations

import re
from pathlib import Path

from heat_treatment_data.parse_conde_common import (
    correlation_record,
    read_page,
    spaced_floats,
)

_COEFFS = re.compile(r"[-+]?\d+\.\d.*$")
_PI = re.compile(r"(?:\\pi_|π_|pi_)(\d+)", re.I)

_VLE_EQUATION = (
    "pi=p_sol/p_H2O=pi_25*(A+B*theta); "
    "A=2-[1+(xi/pi0)^pi1]^pi2; "
    "B=[1+(xi/pi3)^pi4]^pi5-1; "
    "pi_25=1-[1+(xi/pi6)^pi7]^pi8-pi9*exp(-((xi-0.1)^2)/0.005); "
    "theta=T/T_c,H2O"
)


def _slug(label: str) -> str:
    text = label.lower().replace("α", "alpha").replace("β", "beta")
    text = text.replace("\\alpha", "alpha").replace("\\beta", "beta")
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "boundary"


def _split_label(line: str) -> tuple[str, str] | None:
    match = _COEFFS.search(line.strip())
    if match is None or match.start() == 0:
        return None
    label = line.strip()[: match.start()].strip()
    if not label or label.lower().startswith("boundary"):
        return None
    return label, match.group(0)


def _form(solute: str, label: str) -> str:
    if label.lower().startswith("ice"):
        return "licl-ice" if solute == "LiCl" else "cacl2-ice"
    return "polynomial"


def _parse_sle_page(text: str, solute: str, expect: int) -> list[dict]:
    rows: list[tuple[str, list[float]]] = []
    for raw in text.splitlines():
        split = _split_label(raw)
        if split is None:
            continue
        label, rest = split
        coeffs = spaced_floats(rest)
        if len(coeffs) != expect:
            continue
        rows.append((label, coeffs))
    if len(rows) < 2:
        raise ValueError(f"Conde SLE {solute}: expected rows, got {rows!r}")
    out: list[dict] = []
    for order, (label, coeffs) in enumerate(rows):
        form = _form(solute, label)
        stored = coeffs[:3] if form == "polynomial" else coeffs
        if form == "polynomial" and len(coeffs) == 4 and abs(coeffs[3]) > 0:
            raise ValueError(f"Conde SLE {solute} {label}: unexpected A3={coeffs[3]}")
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-sle-{_slug(label)}",
                solute=solute,
                property_name="solubilityBoundary",
                equation=(
                    "theta=A0+A1*xi+A2*xi^2.5 (LiCl ice); "
                    "theta=A0+A1*xi+A2*xi^2+A3*xi^7.5 (CaCl2 ice); "
                    "theta=sum_{i=0..2} A_i*xi^i (crystallization); theta=T/T_c,H2O"
                ),
                coefficients={"A": stored},
                page=4,
                units={"temperature": "K", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
                auxiliaries={
                    "solid": label,
                    "form": form,
                    "order": order,
                    "ice": label.lower().startswith("ice"),
                },
            )
        )
    return out


def _parse_sle(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 6)
    if "Table 1" not in text or "Table 2" not in text:
        raise ValueError("Conde page 6: SLE tables missing from OCR")
    licl, cacl2 = text.split("Table 2", 1)
    return _parse_sle_page(licl, "LiCl", 3) + _parse_sle_page(cacl2, "CaCl2", 4)


def _parse_vle(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 8)
    if "Table 3" not in text:
        raise ValueError("Conde page 8: VLE table missing from OCR")
    licl = [0.0] * 10
    cacl2 = [0.0] * 10
    found = 0
    for raw in text.splitlines():
        indexes = [(int(m.group(1)), m.start()) for m in _PI.finditer(raw)]
        if len(indexes) < 2:
            continue
        for slot, (index, start) in enumerate(indexes):
            end = indexes[slot + 1][1] if slot + 1 < len(indexes) else len(raw)
            nums = spaced_floats(raw[start:end])
            if len(nums) < 2 or index > 9:
                continue
            licl[index] = nums[-2]
            cacl2[index] = nums[-1]
            found += 1
    if found < 10 or any(v == 0.0 for v in licl[1:8]):
        raise ValueError(f"Conde Table 3 incomplete: LiCl={licl} CaCl2={cacl2}")
    out: list[dict] = []
    for solute, coeffs in (("LiCl", licl), ("CaCl2", cacl2)):
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-water-activity",
                solute=solute,
                property_name="waterActivity",
                equation=_VLE_EQUATION,
                coefficients={"pi": coeffs},
                page=6,
                units={"waterActivity": "1", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
            )
        )
    return out


def parse_conde_equilibrium(ocr_dir: Path) -> list[dict]:
    """Return Conde water-activity and solubility-boundary correlations."""
    docs = _parse_vle(ocr_dir) + _parse_sle(ocr_dir)
    docs.sort(key=lambda d: d["id"])
    return docs
