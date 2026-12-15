"""Parse Conde 2014 OCR dumps into solution-property-correlation records.

Refs:
  [92] Conde2014

Coefficients from Surya ``page-NNNN.txt``, checked against ``*.pdftotext.txt``.
"""

from __future__ import annotations

import re
from pathlib import Path

from heat_treatment_data.parse_conde_common import (
    correlation_record,
    read_page,
    sci_pair,
    spaced_floats,
)


def _parse_density(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 11)
    rho: dict[str, list[float]] = {"LiCl": [], "CaCl2": []}
    for raw in text.splitlines():
        line = raw.strip()
        if "varrho_" not in line and "\\varrho_" not in line:
            continue
        nums = spaced_floats(line)
        if len(nums) < 2:
            continue
        rho["LiCl"].append(nums[-2])
        rho["CaCl2"].append(nums[-1])
    if len(rho["LiCl"]) != 4 or len(rho["CaCl2"]) != 4:
        raise ValueError(f"Conde Table 4: expected 4 ρ rows, got {rho}")

    water_b: list[float] = []
    for raw in text.splitlines():
        m = re.match(r"^([0-5])\s+(.+)$", raw.strip())
        if not m:
            continue
        nums = spaced_floats(m.group(2))
        if len(nums) == 1:
            water_b.append(nums[0])
    if len(water_b) != 6:
        raise ValueError(f"Conde Table 5: expected 6 Bᵢ, got {water_b}")

    equation = (
        "rho_sol(xi,T)=rho_H2O(T)*sum_{i=0..3} rho_i*(xi/(1-xi))^i; "
        "rho_H2O(tau)=rho_c*(1+sum B_i*tau^{n_i}), tau=1-theta, rho_c=322 kg/m3"
    )
    water = {"rhoCritical": 322.0, "B": water_b}
    out: list[dict] = []
    for solute, xi_max in (("LiCl", 0.56), ("CaCl2", 0.60)):
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-density",
                solute=solute,
                property_name="density",
                equation=equation,
                coefficients={"rho": rho[solute]},
                page=9,
                units={"density": "kg/m3", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": xi_max},
                auxiliaries={"waterDensity": water},
            )
        )
    return out


def _coeffs_after_h2o(line: str) -> list[float]:
    """Table rows label ``LiCl - H2O`` / ``CaCl2 - H2O``; take numbers after H2O."""
    upper = line.upper()
    idx = upper.find("H2O")
    rest = line[idx + 3 :] if idx >= 0 else line
    return spaced_floats(rest)


def _parse_surface_tension(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 12)
    rows: dict[str, list[float]] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("LiCl"):
            rows["LiCl"] = _coeffs_after_h2o(line)
        elif line.startswith("CaCl"):
            rows["CaCl2"] = _coeffs_after_h2o(line)
    if set(rows) != {"LiCl", "CaCl2"} or any(len(v) != 5 for v in rows.values()):
        raise ValueError(f"Conde Table 6: bad σ rows {rows}")

    water_text = read_page(ocr_dir, 13)
    if "235.8" not in water_text or "1.256" not in water_text:
        raise ValueError("Conde IAPWS surface-tension constants missing from OCR p13")
    equation = (
        "sigma_sol(xi,theta)=sigma_H2O(theta)*(1+sigma1*xi+sigma2*xi*theta"
        "+sigma3*xi*theta^2+sigma4*xi^2+sigma5*xi^3); "
        "sigma_H2O=sigma0*[1-b*(1-theta)]*(1-theta)^mu"
    )
    water = {"sigma0": 235.8, "b": -0.625, "mu": 1.256, "sigma0Unit": "mN/m"}
    out: list[dict] = []
    for solute, coeffs in rows.items():
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-surface-tension",
                solute=solute,
                property_name="surfaceTension",
                equation=equation,
                coefficients={
                    "sigma1": coeffs[0],
                    "sigma2": coeffs[1],
                    "sigma3": coeffs[2],
                    "sigma4": coeffs[3],
                    "sigma5": coeffs[4],
                },
                page=10,
                units={"surfaceTension": "N/m", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
                auxiliaries={"waterSurfaceTension": water},
            )
        )
    return out


def _parse_viscosity(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 14)
    rows: dict[str, list[float]] = {"LiCl": [], "CaCl2": []}
    for raw in text.splitlines():
        line = raw.strip()
        if not re.search(r"(?:\\eta_|eta_|η)[1-4]", line):
            continue
        nums = spaced_floats(line)
        if len(nums) >= 2:
            rows["LiCl"].append(nums[-2])
            rows["CaCl2"].append(nums[-1])
    if any(len(v) != 4 for v in rows.values()):
        raise ValueError(f"Conde Table 7: expected 4 η rows, got {rows}")

    zeta_page = read_page(ocr_dir, 13)
    if r"\frac{1}{0.6}" not in zeta_page and "1/0.6" not in zeta_page:
        raise ValueError("Conde viscosity ζ definition missing from OCR p13")

    equation = (
        "eta_sol=eta_H2O(theta)*exp(eta1*zeta^3.6+eta2*zeta+eta3*zeta/theta+eta4*zeta^2); "
        "zeta=xi/(1-xi)^(1/0.6)"
    )
    out: list[dict] = []
    for solute, coeffs in rows.items():
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-viscosity",
                solute=solute,
                property_name="viscosity",
                equation=equation,
                coefficients={
                    "eta1": coeffs[0],
                    "eta2": coeffs[1],
                    "eta3": coeffs[2],
                    "eta4": coeffs[3],
                },
                page=12,
                units={"viscosity": "Pa·s", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
            )
        )
    return out


def _parse_thermal_conductivity(ocr_dir: Path) -> list[dict]:
    text = read_page(ocr_dir, 16)
    alpha: dict[str, dict[str, float]] = {"LiCl": {}, "CaCl2": {}}
    for raw in text.splitlines():
        line = raw.strip().replace("α", "alpha").replace("\\alpha_", "alpha")
        key = None
        if line.startswith("alpha0") or line.startswith("alpha_0"):
            key = "alpha0"
        elif line.startswith("alpha1") or line.startswith("alpha_1"):
            key = "alpha1"
        if key is None:
            continue
        pair = sci_pair(line)
        if pair is None:
            continue
        alpha["LiCl"][key] = pair[0]
        alpha["CaCl2"][key] = pair[1]
    for solute in ("LiCl", "CaCl2"):
        if set(alpha[solute]) != {"alpha0", "alpha1"}:
            raise ValueError(f"Conde Table 9 incomplete for {solute}: {alpha}")

    compact = text.replace(" ", "")
    if "0.208496" not in compact or "1.747278" not in compact:
        raise ValueError("Conde λ0/λ1 water constants missing from OCR p16")
    water = {"lambda0": 0.208496, "lambda1": 1.747278}
    equation = (
        "lambda_sol=lambda_H2O-alpha_R*zeta_eq; alpha_R=alpha0+alpha1*xi; "
        "zeta_eq=xi*rho_sol*I_s/M (I_s=1 LiCl, 2 CaCl2)"
    )
    out: list[dict] = []
    for solute, ionic in (("LiCl", 1.0), ("CaCl2", 2.0)):
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-thermal-conductivity",
                solute=solute,
                property_name="thermalConductivity",
                equation=equation,
                coefficients={
                    "alpha0": alpha[solute]["alpha0"],
                    "alpha1": alpha[solute]["alpha1"],
                    "ionicStrength": ionic,
                },
                page=14,
                units={"thermalConductivity": "W/(m·K)", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
                auxiliaries={"waterThermalConductivitySubcooled": water},
            )
        )
    return out


def _parse_heat_capacity(ocr_dir: Path) -> list[dict]:
    form = read_page(ocr_dir, 17)
    if "f_1" not in form or "f_2" not in form:
        raise ValueError("Conde Cp general form missing from OCR p17")
    text = read_page(ocr_dir, 18)
    rows: dict[str, list[float]] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("LiCl"):
            rows["LiCl"] = _coeffs_after_h2o(line)
        elif line.startswith("CaCl"):
            rows["CaCl2"] = _coeffs_after_h2o(line)
    if any(len(v) != 8 for v in rows.values()):
        raise ValueError(f"Conde Table 10: expected 8 coeffs, got {rows}")

    equation = (
        "Cp_sol=Cp_H2O*(1-f1(xi)*f2(T)); "
        "f1=A*xi+B*xi^2+C*xi^3 (LiCl xi>0.31: D+E*xi); "
        "f2=F*theta^0.02+G*theta^0.04+H*theta^0.06, theta=T/228-1"
    )
    out: list[dict] = []
    for solute, coeffs in rows.items():
        coef = {k: coeffs[i] for i, k in enumerate("ABCDEFGH")}
        if solute == "LiCl":
            coef["f1CubicConcentrationMax"] = 0.31
        out.append(
            correlation_record(
                record_id=f"conde-{solute.lower()}-heat-capacity",
                solute=solute,
                property_name="heatCapacity",
                equation=equation,
                coefficients=coef,
                page=16,
                units={"heatCapacity": "J/(kg·K)", "concentration": "1"},
                valid_range={"concentrationMin": 0.0, "concentrationMax": 1.0},
            )
        )
    return out


def parse_conde_ocr(ocr_dir: Path) -> list[dict]:
    """Return LiCl/CaCl₂ density, σ, η, k, cp correlation records."""
    docs: list[dict] = []
    docs.extend(_parse_density(ocr_dir))
    docs.extend(_parse_surface_tension(ocr_dir))
    docs.extend(_parse_viscosity(ocr_dir))
    docs.extend(_parse_thermal_conductivity(ocr_dir))
    docs.extend(_parse_heat_capacity(ocr_dir))
    docs.sort(key=lambda d: d["id"])
    return docs
