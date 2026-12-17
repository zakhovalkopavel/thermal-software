"""Write the Li & Lu 2001 aqueous surface-tension coefficient dataset.

Table 1 Γ∞ and K were read from the born-digital PDF and checked on the page
image. Activities use Kim & Frederick (1988) Pitzer parameters, which are not
in this paper and are not stored here.

Refs:
  [106] LiLu2001
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any


def _repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared" / "processed" / "solution").is_dir():
            return parent
    raise RuntimeError(f"repo root not found above {here}")


SOLUTION = _repo_root() / "shared" / "processed" / "solution"

# formula, T_K, gammaInfinity (mol/m^2), K, AAPD, N_p, m_max
# Signs and exponents checked against the journal page image (Table 1).
TABLE_1: list[tuple[str, float, float, float, float, int, float]] = [
    ("AgNO3", 373.15, -3.24e-6, 4.86e-1, 0.45, 6, 13.6),
    ("BaCl2", 303.15, -5.84e-7, 2.60e1, 0.56, 5, 1.60),
    ("CaCl2", 303.15, -4.88e-7, 1.50e1, 0.67, 7, 7.37),
    ("CsCl", 298.15, -1.30e-6, 1.42e0, 0.28, 11, 8.89),
    ("CuSO4", 303.15, -4.50e-6, 1.40e2, 0.16, 3, 1.11),
    ("HCl", 293.15, 4.12e-7, 4.68e-3, 0.51, 7, 14.98),
    ("HClO4", 298.15, 5.69e-8, 1.12e6, 0.90, 6, 11.56),
    ("HNO3", 303.15, 8.05e-7, 1.06e-1, 1.04, 9, 29.09),
    ("H2SO4", 303.15, -6.75e-8, 1.65e3, 0.88, 7, 16.00),
    ("KBr", 293.15, -9.70e-7, 1.70e0, 0.71, 5, 5.60),
    ("KCl", 293.15, -7.31e-7, 4.16e0, 0.33, 4, 3.35),
    ("KC2H3O2", 303.15, 8.57e-7, 1.21e-3, 0.69, 5, 23.79),
    ("K2CrO4", 298.15, -3.67e-7, 1.73e2, 0.14, 6, 1.37),
    ("K3Fe(CN)6", 298.15, -1.85e-7, 1.72e4, 0.62, 16, 1.45),
    ("KI", 298.15, -1.13e-6, 4.65e-1, 0.44, 11, 7.29),
    ("KNO2", 293.15, -1.02e-5, 3.92e-2, 1.57, 8, 36.02),
    ("KNO3", 298.15, -2.38e-6, 1.02e0, 0.12, 6, 2.63),
    ("KOH", 291.15, -5.44e-7, 8.00e0, 0.31, 4, 3.80),
    ("K2SO4", 298.15, -7.05e-6, 9.58e0, 0.50, 12, 1.05),
    ("LaCl3", 298.15, -1.82e-7, 3.38e3, 0.39, 11, 1.03),
    ("LiBr", 303.15, -4.84e-7, 3.39e0, 0.35, 6, 17.27),
    ("LiCl", 298.15, -6.01e-7, 2.61e0, 0.38, 8, 15.67),
    ("MgCl2", 293.15, -2.49e-7, 2.27e2, 0.26, 5, 3.51),
    ("MgSO4", 283.15, -1.25e-4, 3.79e0, 0.42, 3, 2.26),
    ("MnCl2", 291.15, -5.15e-7, 1.36e1, 0.52, 6, 5.62),
    ("NaBr", 293.15, -6.54e-7, 9.10e0, 0.50, 4, 6.48),
    ("NaCl", 298.15, -1.05e-6, 1.20e0, 0.31, 5, 5.50),
    ("NaCHO2", 303.15, -8.56e-7, 1.07e0, 0.31, 11, 9.80),
    ("NaC2H3O2", 303.15, 8.74e-7, 6.23e-3, 0.61, 11, 10.30),
    ("NaC3H5O2", 303.15, 9.58e-7, 1.02e0, 0.25, 11, 4.40),
    ("NaC4H7O2", 303.15, 2.09e-6, 1.25e0, 0.96, 11, 5.86),
    ("Na2CrO4", 303.15, -8.06e-7, 3.77e1, 0.28, 4, 6.60),
    ("NaI", 298.15, -4.80e-7, 1.84e0, 0.34, 8, 8.82),
    ("NaNO3", 291.15, -1.66e-6, 1.25e0, 0.22, 10, 9.84),
    ("NaOH", 291.15, -1.13e-6, 1.17e0, 0.84, 5, 14.00),
    ("Na2SO4", 303.15, -8.37e-7, 7.57e1, 0.25, 3, 1.24),
    ("NH4Cl", 293.15, -1.01e-6, 1.30e0, 0.27, 5, 5.63),
    ("NH4NO3", 293.15, -3.08e-6, 4.89e-1, 0.55, 8, 19.36),
    ("(NH4)2SO4", 303.15, -8.79e-7, 3.84e1, 0.21, 4, 5.06),
    ("RbCl", 298.15, -1.22e-6, 1.19e0, 0.29, 11, 6.94),
    ("SrCl2", 293.15, -4.00e-7, 9.68e1, 0.27, 9, 2.82),
    ("Sr(NO3)2", 291.15, -8.48e-7, 2.05e1, 0.37, 7, 3.12),
    ("UO2SO4", 293.15, -2.68e-5, 2.28e0, 0.54, 12, 2.34),
    ("Zn(NO3)2", 313.15, -2.89e-7, 3.22e1, 0.16, 5, 7.01),
    ("ZnSO4", 298.15, -1.67e-6, 2.64e2, 0.22, 6, 2.86),
]


def _scientific(value: float) -> str:
    mantissa, exponent = f"{value:.6e}".split("e")
    mantissa = mantissa.rstrip("0").rstrip(".") if "." in mantissa else mantissa
    return f"{mantissa}e{int(exponent)}"


def _mark_si(document: dict[str, Any]) -> dict[str, Any]:
    marked: dict[str, Any] = {}
    for key, item in document.items():
        if key in ("gammaInfinity", "k") and isinstance(item, float):
            marked[key] = {"__si__": _scientific(item)}
        elif isinstance(item, dict):
            marked[key] = _mark_si(item)
        elif isinstance(item, list):
            marked[key] = [
                _mark_si(row) if isinstance(row, dict) else row for row in item
            ]
        else:
            marked[key] = item
    return marked


def _dump(path: Path, document: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(_mark_si(document), indent=2, ensure_ascii=False)
    text = re.sub(r'\{\s*"__si__": "([^"]+)"\s*\}', r"\1", text)
    path.write_text(text + "\n", encoding="utf-8")


def coefficients_document() -> dict[str, Any]:
    salts = [
        {
            "formula": formula,
            "temperatureK": temperature_k,
            "gammaInfinity": gamma,
            "k": k,
            "aapd": aapd,
            "pointCount": point_count,
            "molalityMax": molality_max,
        }
        for formula, temperature_k, gamma, k, aapd, point_count, molality_max in TABLE_1
    ]
    return {
        "format": {"id": "solution-surface-tension-model", "version": 1},
        "id": "li-lu-2001-coefficients",
        "content": "coefficients",
        "properties": ["surfaceTension"],
        "confidence": "fitted",
        "basis": {"ref": "LiLu2001", "pages": "2879-2888"},
        "equations": [
            {
                "id": "14",
                "text": "sigma = sigma_w + R T Gamma_inf ln(1 / (1 + K a_MX))",
            },
            {
                "id": "25",
                "text": "Model 1: sigma = sigma_w + R T sum_i Gamma_inf,i ln(1 / (1 + K_i a_i))",
            },
            {
                "id": "29",
                "text": (
                    "Model 2: sigma = sigma_w + R T sum_i Gamma_inf,i "
                    "ln(1 - K_i a_i / (1 + sum_j K_j a_j))"
                ),
            },
        ],
        "ranges": [
            {
                "formula": "14",
                "molalityMax": 36.02,
                "note": "Table 1 m_max; single-salt fit temperature per salt row",
            }
        ],
        "units": {
            "surfaceTension": "N/m",
            "temperature": "K",
            "gammaInfinity": "mol/m^2",
            "k": "1",
            "molality": "mol/kg",
            "aapd": "%",
        },
        "salts": salts,
        "notes": [
            "Paper reports surface tension in mN/m; the stored unit and evaluator use N/m.",
            "Activity a_MX is from the Pitzer equation with Kim & Frederick (1988) "
            "parameters at 25 °C; those parameters are not in this paper.",
            "Pure-water surface tension is an argument; the paper does not print a water equation.",
            "Overall Table 1 AAPD is 0.47. Temperature extrapolation AAPD (Table 2) is 0.91.",
            "Model 1 is preferred for most mixed salts (Table 3 overall AAPD 1.69); "
            "Model 2 for HNO3–KNO3 (Table 4 overall AAPD 1.87).",
        ],
    }


def main() -> None:
    _dump(SOLUTION / "lilu2001" / "coefficients.json", coefficients_document())


if __name__ == "__main__":
    main()
