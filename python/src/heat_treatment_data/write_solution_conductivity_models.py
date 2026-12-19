"""Write the Wang, Magomedov, and Mohamad–Jawad solution datasets.

Calculated grids and figure points are not written. A blank Wang β cell is
omitted; a reader treats a missing β key as zero. Printed defects stay as notes.

Refs:
  [99] WangAnderko2012
  [100] Magomedov1998
  [101] MohamadJawad2022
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

BETA_KEYS = (
    "beta10",
    "beta20",
    "beta30",
    "beta0",
    "beta1T",
    "beta2T",
    "beta1P",
    "beta2P",
)
B_KEYS = ("b0", "b1", "b2", "b3", "b4", "c0", "c1", "c2", "c3", "c4")


def _scientific(value: float) -> str:
    """Three digits, the precision of a printed λ×10³ integer. 0.586 → 5.86e-1."""
    mantissa, exponent = f"{value:.2e}".split("e")
    return f"{mantissa}e{int(exponent)}"


def _mark_si(value: Any) -> Any:
    if isinstance(value, (int, float)):
        return {"__si__": _scientific(float(value))}
    if isinstance(value, list):
        return [_mark_si(item) for item in value]
    return value


def _mark_conductivity(value: Any) -> Any:
    if isinstance(value, dict):
        marked: dict[str, Any] = {}
        for key, item in value.items():
            if key == "thermalConductivity":
                marked[key] = _mark_si(item)
            else:
                marked[key] = _mark_conductivity(item)
        return marked
    if isinstance(value, list):
        return [_mark_conductivity(item) for item in value]
    return value


def _dump(path: Path, document: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(_mark_conductivity(document), indent=2, ensure_ascii=False)
    text = re.sub(r'\{\s*"__si__": "([^"]+)"\s*\}', r"\1", text)
    path.write_text(text + "\n", encoding="utf-8")


def _basis(ref: str, **extra: Any) -> dict[str, Any]:
    block: dict[str, Any] = {"ref": ref}
    block.update(extra)
    return block


def _format() -> dict[str, Any]:
    return {"id": "solution-conductivity-model", "version": 1}


def _beta(left: str, right: str, values: tuple[Any, ...], **extra: Any) -> dict[str, Any]:
    row: dict[str, Any] = {"i": left, "j": right}
    for key, value in zip(BETA_KEYS, values, strict=True):
        if value is not None:
            row[key] = value
    row.update(extra)
    return row


def _interaction(left: str, right: str, values: tuple[float, ...], **extra: Any) -> dict[str, Any]:
    row: dict[str, Any] = {"i": left, "j": right}
    for key, value in zip(B_KEYS, values, strict=True):
        row[key] = value
    row.update(extra)
    return row


def _hkf(
    species: str,
    delta_g: float,
    entropy: float,
    coeffs: tuple[float, float, float, float, float, float, float],
    origin: str,
) -> dict[str, Any]:
    a1, a2, a3, a4, c1, c2, omega = coeffs
    return {
        "species": species,
        "deltaGfKJPerMol": delta_g,
        "entropyJPerMolK": entropy,
        "a1": a1,
        "a2": a2,
        "a3": a3,
        "a4": a4,
        "c1": c1,
        "c2": c2,
        "omega": omega,
        "origin": origin,
    }


def wang_document() -> dict[str, Any]:
    """Tables 2–5 and the printed constants. No figure points."""
    shared_pair = (0.62187, 740.58, 2.8322, -30851, 23.961, 32720, -3800)
    ions = [
        ("Na+", 0.0, 0.0, 0.4860597),
        ("Mg2+", -0.496250, 0.052652, 0.0547421),
        ("Ca2+", -0.052799, 0.126519, 0.0106568),
        ("K+", -0.382485, 0.044932, 0.0105797),
        ("Cl-", -0.360439, 0.006076, 0.5657647),
        ("SO42-", -0.029457, 0.044903, 0.0292643),
        ("HCO3-", -0.215690, -0.167037, 0.0017803),
        ("Br-", -1.147163, 0.249998, 0.0008728),
        ("CO32-", 0.341711, 0.0, 0.0002477),
    ]
    pairs = [
        _beta("Ca2+", "Na+", (0.393279, 53.6907, None, None, -0.0127655, 0.0032884, -5.7153e-5, -0.131628)),
        _beta("Cl-", "SO42-", (-0.476331, 7.39369, 0.64766, -6.7955, 0.0011964, 0.0022777, None, None)),
        _beta("K+", "Ca2+", (None, 0.140609, None, None, None, 0.032807, None, 1.71576)),
        _beta("K+", "Cl-", (None, -0.109253, None, None, None, 0.024143, None, -0.0181361)),
        _beta("K+", "Na+", (None, 28.4987, None, None, None, 0.0045518, None, None)),
        _beta("K+", "SO42-", (None, -4.88329, None, None, None, 0.0085209, None, -0.0060100)),
        _beta("Mg2+", "Ca2+", (0.000757, -113.373, None, None, 0.0330266, 0.0022158, 0.0149972, -1.71478)),
        _beta("Mg2+", "Cl-", (0.0344483, -0.797660, -0.0374002, 0.820409, -0.0204675, -0.0906346, None, 0.00799346)),
        _beta("Mg2+", "Na+", (0.392105, 28.5040, None, None, -0.104770, -0.00152455, -0.00123718, 0.245534)),
        _beta("Mg2+", "SO42-", (None, -0.879678, None, None, None, 0.00777823, None, -0.0416195)),
        _beta("Na+", "Br-", (0.008051, None, None, None, None, None, None, None)),
        _beta("Na+", "Cl-", (0.00348241, -3.00155, None, None, 0.00718169, -0.00069711, -4.3196e-6, -0.0083663)),
        _beta("Na+", "CO32-", (-0.12133, -19.0519, 0.104008, 9.82429, -0.00160097, -0.0042375, None, None)),
        _beta(
            "Na+",
            "HCO3-",
            (None, -77.1356, None, None, None, None, None, None),
            printedCharge="2-",
            note="The row is printed as HCO3 with charge 2-. The ion list in the paper is HCO3-.",
        ),
    ]
    states = [
        _hkf("Na+", -261.881, 58.4086, (0.1839, -228.5, 3.256, -27260, 18.18, -29810, 33060), "cited"),
        _hkf("K+", -282.462, 101.044, (0.3559, -147.3, 5.435, -27120, 7.4, -17910, 19270), "cited"),
        _hkf("Mg2+", -453.960, -138.100, (-0.08217, -859.9, 8.39, -23900, 20.8, -58920, 153720), "cited"),
        _hkf("Ca2+", -552.790, -56.484, (-0.01947, -725.2, 5.2966, -24792, 9, -25220, 123660), "cited"),
        _hkf("Cl-", -131.290, 56.735, (0.4032, 480.1, 5.563, -28470, -4.4, -57140, 145600), "cited"),
        _hkf("SO42-", -744.495, 18.828, (0.83014, -198.46, -6.2122, -26970, 1.64, -179980, 314630), "cited"),
        _hkf("Br-", -104.053, 82.8432, (0.5269, 659.4, 4.745, -31430, -3.8, -68110, 138580), "cited"),
        _hkf("MgCl2(aq)", -623.223, 2.8920, shared_pair, "adjusted"),
        _hkf("CaCl2(aq)", -794.040, 67.7344, shared_pair, "adjusted"),
        _hkf("MgSO4(aq)", -1192.380, 10.6358, (0, 0, 0, 0, 0, 0, 0), "adjusted"),
        _hkf("CaSO4(aq)", -1311.00, 27.5149, (0.24079, -189.92, 6.4895, -27004, -8.4942, -81271, -100), "adjusted"),
        _hkf("MgCO3(aq)", -1004.34, 57.4894, (-0.07355, -957.45, 9.5062, -23831, -10.2416, -86159, -3800), "adjusted"),
        _hkf("CaCO3(aq)", -1099.61, 41.2383, (-0.03907, -873.25, 9.1753, -24179, -11.5309, -90641, -3800), "adjusted"),
    ]
    interactions = [
        _interaction("Na+", "Cl-", (15611, 7.9642, -357990, -0.0036431, -2892.7, -30086, -15.010, 699850, 0.0068210, 5552.3)),
        _interaction("Na+", "SO42-", (54889, 25.452, -1320670, -0.010792, -10024, -99000, -45.463, 2.4044, 0.019281, 18048), note="c2 is printed as 2.4044."),
        _interaction("Na+", "HCO3-", (115.42, -0.16614, -19956, 0, 0, -223.57, 0.33162, 39807, 0, 0)),
        _interaction("Na+", "CO32-", (-185.30, 0.77147, 4695.4, -0.0009064, 0, 141.71, -0.97790, 19526, 0.0014692, 0)),
        _interaction("K+", "Cl-", (15088, 7.2361, -354190, -0.0031415, -2771.6, -26853, -12.857, 635046, 0.0056499, 4927.6)),
        _interaction("K+", "SO42-", (242.38, -0.33309, -50023, 0, 0, -491.11, 0.71822, 99893, 0, 0)),
        _interaction("K+", "HCO3-", (-65.408, 0.093347, 10980, 0, 0, 0, 0, 2380.9, 0, 0)),
        _interaction("K+", "CO32-", (103.87, -0.12725, -29244, 0, 0, -322.26, 0.46417, 71799, 0, 0)),
        _interaction("Mg2+", "Cl-", (-46.090, 0.036682, -12896, 8.2938e-6, 0, 110.43, -0.24025, 11645, 0.00031976, 0)),
        _interaction("Mg2+", "SO42-", (-179.74, 0.27012, 14930, 0, 0, 86.576, 0, 8980.2, 0, 0)),
        _interaction("Mg2+", "HCO3-", (0, 0, 2479.1, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("Ca2+", "Cl-", (-95.993, 0.47023, -17371, -5.6755e-4, 0, -0.69437, -0.42158, 43726, 0.00079111, 0)),
        _interaction("Ca2+", "SO42-", (10888, -16.973, -1770400, 0, 0, -15416, 24.216, 2508590, 0, 0)),
        _interaction("Ca2+", "HCO3-", (-287.82, 0.51115, 48333, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("Ca2+", "CO32-", (0, 0, -155596, 0, 0, 0, 0, 265383, 0, 0)),
        _interaction("Na+", "K+", (-93.0411, -0.234488, 37002.7, 5.62879e-4, 0, -64.633, 0.881525, -29428.5, -0.0012859, 0)),
        _interaction("Na+", "Mg2+", (-28.8624, 0.0351923, 8744.27, 0, 0, 0, 0, -6373.88, 0, 0)),
        _interaction("Na+", "Ca2+", (11.2685, -0.026379, 2905.5, 0, 0, 0, 0, -6685.21, 0, 0)),
        _interaction("K+", "Mg2+", (-28.2506, 0.0311345, 16139.0, 0, 0, 0, 0, -13262.6, 0, 0)),
        _interaction("K+", "Ca2+", (-43.804, 0.0468862, 23092.5, 0, 0, 0, 0, -18687.4, 0, 0)),
        _interaction("Cl-", "SO42-", (-7.1362, 0.010742, 1712.4, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("Cl-", "HCO3-", (-4.5121, 0.010091, 0, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("Cl-", "CO32-", (0.84118, 0, 504.19, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("SO42-", "CO32-", (41.194, -0.034779, 0, 0, 0, -50.512, 0, 0, 0, 0)),
        _interaction("CaCl2(aq)", "Na+", (-27.3022, 0, 17433, 0, 0, 0, 0, 0, 0, 0), note="b2 is printed as 17433. with a trailing decimal and no further digits."),
        _interaction("CaCl2(aq)", "K+", (-24.2268, 0, 18665.2, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaCl2(aq)", "H2O", (-9.09197, 0, 0, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("MgCl2(aq)", "Na+", (0, 0, -11710.7, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("MgCl2(aq)", "K+", (0, 0, -9228.3, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("MgSO4(aq)", "Cl-", (0, 0, -1669.9, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaSO4(aq)", "Na+", (-194.69, 0.33604, 28460, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaSO4(aq)", "K+", (372.48, -0.34581, -86359, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaSO4(aq)", "Mg2+", (0, 0, -10443, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaSO4(aq)", "Cl-", (205.01, -0.27042, -41233, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaCO3(aq)", "Na+", (0, 0, 2791.9, 0, 0, 0, 0, 0, 0, 0)),
        _interaction("CaCO3(aq)", "K+", (0, 0, 2791.9, 0, 0, 0, 0, 0, 0, 0)),
    ]
    if len(pairs) != 14 or len(states) != 13 or len(interactions) != 36:
        raise RuntimeError("Wang table sizes drifted")
    return {
        "format": _format(),
        "id": "wang-anderko-2012",
        "content": "coefficients",
        "properties": ["thermalConductivity"],
        "confidence": "fitted",
        "basis": _basis("WangAnderko2012", pages="235-258"),
        "equations": [
            {"id": "1", "text": "lambda = lambda_H2O(T,P) + sum_i x_i alpha_i + sum_i sum_k f_i f_k beta_ik"},
            {"id": "3", "text": "alpha_i = alpha1_i + alpha2_i exp(-K (T - T0)); alpha(Na+) = 0"},
            {"id": "5", "text": "f_i = (x_i / max(1, |z_i|)) / sum_m (x_m / max(1, |z_m|))"},
            {"id": "6", "text": "beta = beta1 + beta2 Ix^2 + beta3 exp(beta0 Ix); beta_m = beta_m0 exp(beta_mT (T-T0)) + beta_mP (P-P0) for m=1,2,3"},
            {"id": "7", "text": "Ix = (1/2) sum_ions z_i^2 x_i + sum_ion-pairs x_n"},
        ],
        "constants": {
            "KPerK": 0.023,
            "referenceTemperatureK": 273.15,
            "referencePressureBar": 1,
        },
        "ranges": [
            {
                "formula": "1-9",
                "temperatureMinK": 273,
                "temperatureMaxK": 573,
                "pressureUpToBar": 1400,
            }
        ],
        "units": {
            "thermalConductivity": "W/(m·K)",
            "temperature": "K",
            "pressure": "bar",
            "moleFraction": "1",
            "molality": "mol/kg",
            "alpha": "W/(m·K)",
            "beta": "W/(m·K)",
        },
        "ions": [
            {
                "species": species,
                "alpha1": alpha1,
                "alpha2": alpha2,
                "referenceSeawaterMolality": molality,
            }
            for species, alpha1, alpha2, molality in ions
        ],
        "conductivityPairs": pairs,
        "speciation": {
            "confidence": "fitted",
            "basis": _basis("WangAnderko2012", pages="235-258"),
            "closed": False,
            "constants": {"debyeHuckelRho": 14.0, "ionicInteractionA1": 0.01},
            "standardStates": states,
            "interactions": interactions,
        },
        "notes": [
            "A missing beta key is a blank Table 3 cell and means zero.",
            "The double sum is printed over both index orders. The paper does not say whether a tabulated beta is applied once or as both (i,k) and (k,i).",
            "An ion-pair alpha is the sum of the constituent ion alphas. No stoichiometric multiplier is printed.",
            "Table 4 repeats the header a_HKF,2 and prints a_HKF,3 in the fourth a column. Stored order is a1, a2, a3, a4, c1, c2, omega.",
            "Ion a1..omega values are the calorie-based HKF coefficients cited by the table. The table does not print that unit.",
            "Table 4 prints the ion-pair subscript as (ab). The text says (aq). Species ids use (aq).",
            "Speciation is not a closed program. The HKF equation, solvent density, dielectric constant, activity conversion, and solver are not in the paper.",
            "Pure-water conductivity is IAPWS 2011. Those coefficients are not in the paper and are not stored.",
        ],
    }


def _salt(formula: str, a_times_1e7: int, limited_solubility: bool = False) -> dict[str, Any]:
    """Table 1 prints A×10^7. Store A, the number formulas (1)–(3) use."""
    row: dict[str, Any] = {"formula": formula, "a": {"__si__": _scientific(a_times_1e7 * 1e-7)}}
    if limited_solubility:
        row["solubilityBelow20WtPercent"] = True
    return row


def magomedov_coefficients() -> dict[str, Any]:
    salts = [
        _salt("NaF", -9000, True),
        _salt("KCl", 30500),
        _salt("LiCl", 36500),
        _salt("NaCl", 16500),
        _salt("BaCl2", 16500),
        _salt("CaCl2", 18000),
        _salt("CdCl2", 16000),
        _salt("MgCl2", 39000),
        _salt("ZnCl2", 36500),
        _salt("KBr", 37000),
        _salt("LiBr", 43000),
        _salt("NaBr", 30500),
        _salt("BaBr2", 27500),
        _salt("CaBr2", 33000),
        _salt("MgBr2", 43500),
        _salt("KI", 38100),
        _salt("NaI", 33500),
        _salt("BaI2", 29500),
        _salt("KNO3", 26000),
        _salt("NaNO3", 14500),
        _salt("Ba(NO3)2", 15300, True),
        _salt("Ca(NO3)2", 16000),
        _salt("Cu(NO3)2", 29700),
        _salt("Sr(NO3)2", 16300),
        _salt("Na2SO4", -1200, True),
        _salt("MgSO4", 12500, True),
        _salt("ZnSO4", 18000),
        _salt("K2CO3", 29000),
        _salt("Na2CO3", 13000, True),
    ]
    if len(salts) != 29:
        raise RuntimeError("Magomedov Table 1 size drifted")
    return {
        "format": _format(),
        "id": "magomedov-1998-coefficients",
        "content": "coefficients",
        "properties": ["thermalConductivity"],
        "confidence": "fitted",
        "basis": _basis("Magomedov1998", pages="48-54"),
        "equations": [
            {
                "id": "1",
                "text": "lambda(P,T,c) = lambda_H2O(P,T) * (1 - sum_i A_i (c_i + 2.00e-4 c_i^3)) - 2.00e-8 P T sum_i c_i",
            },
            {
                "id": "2",
                "text": "lambda_H2O in (1) is replaced by 7.00e-9 T^3 - 1.51e-5 T^2 + 8.80e-3 T - 8.62e-1 + 1.60e-6 P T",
            },
            {"id": "3", "text": "Near saturation, (1) uses lambda_H2O on the saturation line at the same T."},
            {"id": "4", "text": "lambda(P,T,c) = lambda(s,T,c) * (1.90 rho(P,T,c) / rho(s,T,c) - 0.90)"},
        ],
        "constants": {
            "cubicFactor": 2.0e-4,
            "pressureTerm": 2.0e-8,
            "waterT3": 7.0e-9,
            "waterT2": -1.51e-5,
            "waterT": 8.80e-3,
            "waterConstant": -0.862,
            "waterPressureTemperature": 1.60e-6,
            "densitySlope": 1.90,
            "densityIntercept": 0.90,
        },
        "ranges": [
            {
                "formula": "1-2",
                "temperatureMinK": 273.15,
                "temperatureMaxK": 473.15,
                "pressureMinMPa": 0.1,
                "pressureMaxMPa": 100,
                "massPercentMin": 0.1,
                "massPercentMax": 25,
            },
            {
                "formula": "3",
                "temperatureMinK": 273.15,
                "temperatureMaxK": 613.15,
                "massPercentMin": 0.1,
                "massPercentMax": 25,
            },
        ],
        "units": {
            "thermalConductivity": "W/(m·K)",
            "temperature": "K",
            "pressure": "MPa",
            "massPercent": "wt%",
            "a": "1/wt%",
        },
        "salts": salts,
        "notes": [
            "a is the A of formulas (1)–(3). The printed Table 1 number 16500 is stored as 1.65e-3.",
            "The cubic term is c_i^3 inside A_i (c_i + 2.00e-4 c_i^3). The pressure term is outside the product with lambda_water.",
            "Water conductivities for formulas (1) and (3), and the solution densities for formula (4), are not printed and are not stored.",
        ],
    }


def _mixture(
    components: list[tuple[str, float]],
    temperatures: list[float],
    columns: list[list[int | None]],
) -> dict[str, Any]:
    points: list[dict[str, Any]] = []
    for index, temperature in enumerate(temperatures):
        values = [column[index] for column in columns]
        if all(value is None for value in values):
            continue
        numbers: list[int] = []
        for value in values:
            if value is None:
                raise RuntimeError(f"partial conductivity row at {temperature} K")
            numbers.append(value)
        conductivity: float | list[float] = numbers[0] / 1000 if len(numbers) == 1 else [value / 1000 for value in numbers]
        points.append({"temperatureK": temperature, "thermalConductivity": conductivity})
    return {
        "components": [{"formula": formula, "massPercent": mass} for formula, mass in components],
        "points": points,
    }


def _table(
    table_id: str,
    pages: str,
    source: str,
    near_saturation: bool,
    mixtures: list[dict[str, Any]],
    pressures: list[float] | None = None,
) -> dict[str, Any]:
    table: dict[str, Any] = {
        "id": table_id,
        "pages": pages,
        "source": source,
        "nearSaturation": near_saturation,
    }
    if pressures is not None:
        table["pressuresMPa"] = pressures
    table["mixtures"] = mixtures
    return table


def _state_count(tables: list[dict[str, Any]]) -> int:
    count = 0
    for table in tables:
        for mixture in table["mixtures"]:
            for point in mixture["points"]:
                value = point["thermalConductivity"]
                count += len(value) if isinstance(value, list) else 1
    return count


def magomedov_measurements() -> dict[str, Any]:
    """Experimental columns of Tables 2–5. Calculated columns are omitted."""
    t8 = [293.15, 313.15, 333.15, 353.15, 373.15, 393.15, 423.15, 473.15]
    t7 = [293.15, 313.15, 333.15, 353.15, 373.15, 393.15, 473.15]
    t4 = [293.15, 333.15, 373.15, 473.15]
    t_sat = [293.15, 313.15, 333.15, 353.15, 373.15, 393.15, 453.15, 473.15, 523.15]
    t6 = [293.15, 333.15, 373.15, 423.15, 473.15, 523.15]
    paper15 = "Abdullaev, Eldarov, Vakhabov, Zulfugarov, Izv. vuzov. Neft i gaz, 1992, no. 3-4, p. 61"
    paper13 = "Vakhabov, Eldarov, Yakubova, Izv. vuzov. Neft i gaz, 1992, no. 5, p. 51"
    paper16 = "Eldarov, Vakhabov, Babaeva, Akhmedova, Izv. vuzov. Neft i gaz, 1992, no. 9-10, p. 59"
    table2 = [
        ([("NaCl", 4), ("MgCl2", 4), ("CaCl2", 2)], [595, 626, 650, 666, 676, 680, 681, 665], [604, 636, 660, 676, 687, 692, 693, 682]),
        ([("NaCl", 5), ("MgCl2", 5), ("CaCl2", 5)], [588, 619, 643, 658, 668, 673, 673, 658], [597, 628, 652, 669, 679, 685, 686, 674]),
        ([("NaCl", 10), ("MgCl2", 5), ("CaCl2", 5)], [581, 612, 635, 651, 660, 666, 665, 650], [590, 621, 644, 660, 671, 676, 678, 666]),
        ([("NaCl", 15), ("MgCl2", 10), ("CaCl2", 5)], [562, 591, 614, 629, 638, 643, 643, 628], [571, 600, 623, 639, 649, 654, 656, 645]),
    ]
    table3 = [
        ([("MgCl2", 2), ("MgSO4", 1)], t7, [601, 631, 654, 670, 680, 685, 669], [610, 640, 666, 680, 691, 697, 684]),
        ([("MgCl2", 5), ("MgSO4", 5)], t7, [586, 615, 637, 653, 665, 671, 654], [595, 624, 647, 664, 674, 680, 670]),
        ([("MgCl2", 3), ("MgSO4", 2)], t7, [596, 626, 649, 665, 675, 680, 666], [605, 636, 656, 675, 684, 692, 682]),
        ([("MgCl2", 10), ("MgSO4", 5)], t7, [571, 600, 621, 637, 647, 651, 638], [581, 609, 631, 647, 657, 665, 654]),
        ([("MgCl2", 10), ("MgSO4", 10)], t4, [569, 613, 638, 629], [573, 623, 649, 646]),
    ]
    sulfate = [
        ([("NaCl", 6.7), ("Na2SO4", 3.3)], [587, 619, 643, 658, 667, 671, None, 652, None]),
        ([("NaCl", 10), ("Na2SO4", 5)], [582, 614, 638, 653, 662, 666, None, 647, None]),
        ([("NaCl", 13.3), ("Na2SO4", 6.7)], [577, 610, 633, 648, 661, 661, None, 642, None]),
        ([("NaCl", 6.7), ("KCl", 3.3)], [586, 618, 642, 657, 666, 675, 661, 651, 609]),
        ([("NaCl", 10), ("KCl", 5)], [580, 612, 636, 651, 650, 665, 656, 646, 603]),
        ([("NaCl", 13.3), ("KCl", 6.7)], [574, 606, 630, 645, 654, 658, 649, 639, 597]),
    ]
    table5 = [
        ([("NaCl", 2), ("MgCl2", 2), ("CaCl2", 1)], [592, 647, 671, 675, 657, 615]),
        ([("NaCl", 4), ("MgCl2", 4), ("CaCl2", 2)], [586, 641, 669, 667, 650, 608]),
        ([("NaCl", 5), ("MgCl2", 5), ("CaCl2", 5)], [579, 633, 657, 660, 642, 601]),
        ([("NaCl", 10), ("MgCl2", 5), ("CaCl2", 5)], [573, 626, 650, 652, 635, 595]),
        ([("NaCl", 15), ("MgCl2", 10), ("CaCl2", 5)], [553, 605, 627, 630, 613, 574]),
        ([("NaCl", 15), ("MgCl2", 15), ("CaCl2", 10)], [536, 586, 609, 615, 594, 557]),
    ]
    tables = [
        _table("2", "49", "15", False, [_mixture(components, t8, [at20, at40]) for components, at20, at40 in table2], [20, 40]),
        _table(
            "3",
            "50",
            "13",
            False,
            [_mixture(components, temperatures, [at20, at40]) for components, temperatures, at20, at40 in table3],
            [20, 40],
        ),
        _table("4", "50", "16", True, [_mixture(components, t_sat, [values]) for components, values in sulfate]),
        _table("5", "51", "15", True, [_mixture(components, t6, [values]) for components, values in table5]),
    ]
    if _state_count(tables) != 212:
        raise RuntimeError(f"Magomedov measurement count is {_state_count(tables)}, expected 212")
    return {
        "format": _format(),
        "id": "magomedov-1998-measurements",
        "content": "measurements",
        "properties": ["thermalConductivity"],
        "confidence": "measured",
        "basis": _basis("Magomedov1998", pages="48-54"),
        "sources": [
            {"id": "13", "citedWork": paper13},
            {"id": "15", "citedWork": paper15},
            {"id": "16", "citedWork": paper16},
        ],
        "units": {
            "temperatureK": "K",
            "pressureMPa": "MPa",
            "massPercent": "wt%",
            "thermalConductivity": "W/(m·K)",
        },
        "tables": tables,
        "notes": [
            "thermalConductivity is W/(m·K). The printed table number 586 is stored as 5.86e-1.",
            "sources lists each cited paper once. A table points at one source id and carries its own journal page.",
            "points are grouped by composition. Where pressuresMPa is set, thermalConductivity follows that order.",
            "Calculated columns (1), (2), (3), and (4), and Tables 6 and 7, are not stored.",
            "Tables 2 and 3 have no experimental column at 0.1–2 MPa.",
        ],
    }


def _ion(species: str, coefficient: float, note: str | None = None) -> dict[str, Any]:
    row: dict[str, Any] = {"species": species, "a": coefficient}
    if note is not None:
        row["note"] = note
    return row


def _system(formula: str, a_times_1e5: int, molar_mass: float) -> dict[str, Any]:
    """Table 3 prints A×10^5. Store A, the number formula (5) uses."""
    return {
        "formula": formula,
        "a": {"__si__": _scientific(a_times_1e5 * 1e-5)},
        "molarMassGPerMol": molar_mass,
    }


def mohamad_document() -> dict[str, Any]:
    below = "below 1 mol/L"
    high = "high-concentration deviations"
    one = "one solution"
    little = "little data"
    ions = [
        _ion("OH-", 0.0180, below),
        _ion("F-", 0.0018, high),
        _ion("Cl-", -0.0047),
        _ion("Br-", -0.0150),
        _ion("I-", -0.0236),
        _ion("NO2-", -0.0040),
        _ion("NO3-", -0.0060),
        _ion("ClO3-", -0.0122, one),
        _ion("ClO4-", -0.0150, one),
        _ion("BrO3-", -0.0122, one),
        _ion("CO32-", -0.0065, below),
        _ion("SiO32-", -0.0080, one),
        _ion("SO32-", -0.0020, one),
        _ion("SO42-", 0.0010),
        _ion("S2O32-", -0.0070, below),
        _ion("CrO42-", 0.0010, one),
        _ion("Cr2O72-", -0.0137, one),
        _ion("H+", -0.0078),
        _ion("Li+", -0.0030, high),
        _ion("Na+", 0.0),
        _ion("K+", -0.0065),
        _ion("NH4+", -0.0100, little),
        _ion("Mg2+", -0.0080),
        _ion("Ca2+", -0.0005),
        _ion("Sr2+", -0.0034),
        _ion("Ba2+", -0.0066),
        _ion("Ag+", -0.0090, one),
        _ion("Cu2+", -0.0140, little),
        _ion("Zn2+", -0.0140, little),
        _ion("Pb2+", -0.0080, little),
        _ion("Co2+", -0.0100, one),
        _ion("Al3+", -0.0280, one),
        _ion("Th4+", -0.0375, one),
    ]
    systems = [
        _system("AgF", 119, 126.866),
        _system("KI", 380, 166.003),
        _system("KF", 185, 58.096),
        _system("LiI", 417, 133.846),
        _system("KCl", 315, 74.551),
        _system("NaI", 310, 149.894),
        _system("LiCl", 380, 42.394),
        _system("NH4I", 487, 144.943),
        _system("NaCl", 168, 58.443),
        _system("RbI", 317, 212.372),
        _system("RbCl", 229, 120.921),
        _system("BaI2", 289, 391.139),
        _system("BaCl2", 160, 208.236),
        _system("CaI2", 340, 293.889),
        _system("CaCl2", 187, 110.986),
        _system("CoI2", 384, 312.813),
        _system("CdCl2", 170, 183.316),
        _system("MgI2", 417, 278.113),
        _system("CoCl2", 314, 129.839),
        _system("NiI2", 392, 312.496),
        _system("CuCl2", 350, 134.452),
        _system("SrI2", 310, 341.425),
        _system("FeCl2", 280, 126.753),
        _system("ZnI2", 403, 319.189),
        _system("FeCl3", 286, 162.206),
        _system("HNO3", 350, 63.012),
        _system("MgCl2", 384, 95.211),
        _system("AgNO3", 185, 169.872),
        _system("MnCl2", 265, 125.844),
        _system("KNO3", 260, 101.102),
        _system("NiCl2", 330, 129.606),
        _system("LiNO3", 274, 68.945),
        _system("SrCl2", 170, 158.526),
        _system("NaNO3", 148, 84.994),
        _system("ZnCl2", 360, 136.286),
        _system("RbNO3", 206, 147.480),
        _system("NaClO3", 240, 106.440),
        _system("Ca(NO3)2", 160, 164.087),
        _system("NaClO4", 250, 122.438),
        _system("Cd(NO3)2", 155, 236.417),
        _system("K2CrO4", 130, 194.190),
        _system("Co(NO3)2", 252, 182.941),
        _system("Na2CrO4", -13, 161.972),
        _system("Cu(NO3)2", 280, 187.553),
        _system("Na2S2O3", 93, 158.110),
        _system("Mg(NO3)2", 283, 148.312),
        _system("KBr", 362, 119.002),
        _system("Ni(NO3)2", 255, 182.717),
        _system("LiBr", 410, 86.845),
        _system("Pb(NO3)2", 127, 331.224),
        _system("NaBr", 280, 102.894),
        _system("Sr(NO3)2", 153, 211.627),
        _system("NH4Br", 514, 97.942),
        _system("Zn(NO3)2", 288, 189.387),
        _system("RbBr", 286, 165.372),
        _system("CoSO4", 118, 154.989),
        _system("BaBr2", 244, 297.138),
        _system("CuSO4", 168, 159.602),
        _system("CaBr2", 297, 199.888),
        _system("MgSO4", 122, 120.361),
        _system("CdBr2", 258, 272.218),
        _system("NiSO4", 121, 154.756),
        _system("CoBr2", 364, 218.741),
        _system("ZnSO4", 169, 161.436),
        _system("FeBr2", 350, 215.655),
        _system("Li2SO4", 96, 109.938),
        _system("MgBr2", 410, 184.113),
        _system("(NH4)2SO4", 302, 132.133),
        _system("NiBr2", 362, 218.496),
        _system("NaBrO3", 170, 150.891),
        _system("SrBr2", 266, 247.428),
        _system("H2SO4", 290, 98.077),
        _system("ZnBr2", 392, 225.210),
        _system("H2CrO4", 260, 118.009),
    ]
    if len(ions) != 33 or len(systems) != 74:
        raise RuntimeError("Mohamad table sizes drifted")
    return {
        "format": _format(),
        "id": "mohamad-jawad-2022",
        "content": "coefficients",
        "properties": ["thermalConductivity", "viscosity"],
        "confidence": "fitted",
        "basis": _basis("MohamadJawad2022", pages="851-866"),
        "equations": [
            {"id": "1", "text": "lambda_E(N, 293 K) = lambda_W(293 K) + 1.163 sum_i a_i N_i"},
            {"id": "4", "text": "lambda_E(Ps, N, T) = lambda_W(Ps, T) * (1 + 1.938 sum_i a_i N_i)"},
            {
                "id": "5",
                "text": "lambda_E(P,T,c) = lambda_W(P,T) * ((1 - sum_i (A_i c_i + 2e-4 c^3)) - 2e-8 P T sum_i c_i)",
            },
            {
                "id": "6",
                "text": "lambda_E(P,T,c) = lambda_E(Ps,T,c) * ((1.7 rho_W(P,T)/rho_W(Ps,T) - 0.7) - 2.5e-8 P T sum_i c_i)",
            },
            {"id": "7", "text": "lambda_W(P,T) = lambda_W(Ps,T) * (1.7 rho_W(P,T)/rho_W(Ps,T) - 0.7)"},
            {
                "id": "8",
                "text": "eta_E(P,T,c) = eta_E(Ps,T,c) * ((1.7 rho_W(P,T)/rho_W(Ps,T) - 0.7) - 2.5e-8 P T c) + 1.6e-4 P T / (P1 T1)",
            },
            {
                "id": "9",
                "text": "eta_W(P,T) = eta_W(Ps,T) * (1.7 rho_W(P,T)/rho_W(Ps,T) - 0.7) + 1.6e-4 P T / (P1 T1)",
            },
        ],
        "constants": {
            "kcalToWattPerMetreKelvinHour": 1.163,
            "saturationBracket": 1.938,
            "cubicMassPercent": 2e-4,
            "conductivityPressureTerm": 2e-8,
            "densityRatioSlope": 1.7,
            "densityRatioIntercept": 0.7,
            "viscosityPressureTerm": 2.5e-8,
            "viscosityAdditive": 1.6e-4,
            "referencePressureMPa": 1,
            "referenceTemperatureK": 1,
        },
        "ranges": [
            {"formula": "1", "temperatureK": 293},
            {"formula": "4", "pressureMinMPa": 0.1, "pressureMaxMPa": 2, "temperatureMinK": 293, "temperatureMaxK": 473},
            {
                "formula": "5",
                "temperatureMinK": 293,
                "temperatureMaxK": 473,
                "pressureMinMPa": 0.1,
                "pressureMaxMPa": 100,
                "massPercentMin": 0,
                "massPercentMax": 25,
            },
            {"formula": "6-7", "pressureMinMPa": 0.1, "pressureMaxMPa": 2, "temperatureMinK": 273, "temperatureMaxK": 473},
            {
                "formula": "8",
                "temperatureMinK": 333,
                "temperatureMaxK": 473,
                "pressureMinMPa": 0.1,
                "pressureMaxMPa": 100,
                "massPercentMin": 0,
                "massPercentMax": 25,
            },
        ],
        "units": {
            "thermalConductivity": "W/(m·K)",
            "viscosity": "uPa·s",
            "temperature": "K",
            "pressure": "MPa",
            "massPercent": "wt%",
            "molarity": "mol/dm3",
            "a": "1/wt% for a system; kcal/(m·h·K) for an ion",
            "molarMassGPerMol": "g/mol",
        },
        "ions": ions,
        "systems": systems,
        "notes": [
            "N is printed as 10 r c / m, with N in mol/dm3, c in wt%, m in g/mol, and r described as g/dm3. With r in g/dm3 the molarity is r c / (100 m). With r in g/cm3, N = 10 r c / m.",
            "In formula (5) the cubic term is c^3 with no salt index, inside the sum, and the pressure term is inside the bracket that multiplies lambda_W.",
            "a on a system is the A of formula (5). The printed Table 3 number 168 is stored as 1.68e-3. Formula (5) does not use the molar mass.",
            "A Table 1 footnote is a reliability note, not an extra digit. CO32- is -0.0065.",
            "Table 4 is checkpoints.json. Table 2 is Riedel's formula (1) conductivity at 293 K, not a measurement. Tables 5–9 and the figures are not stored.",
            "Numbered citations in the paper do not match its bibliography. Those numbers are not stored as sources.",
            "Saturation-line conductivity, saturation-line viscosity, and water density are inputs. They are not printed and are not stored.",
        ],
    }


def _checkpoint_file(
    file_id: str,
    ref: str,
    pages: str,
    table: dict[str, Any],
    notes: list[str],
) -> dict[str, Any]:
    return {
        "format": _format(),
        "id": file_id,
        "content": "checkpoints",
        "properties": ["thermalConductivity"],
        "confidence": "fitted",
        "basis": _basis(ref, pages=pages),
        "units": {
            "temperatureK": "K",
            "pressureMPa": "MPa",
            "massPercent": "wt%",
            "thermalConductivity": "W/(m·K)",
        },
        "tables": [table],
        "notes": notes,
    }


def magomedov_checkpoints() -> dict[str, Any]:
    """Printed formula-(2) cells from Table 3. Two temperatures for each mixture."""
    selected = [
        (2, 1, [(293.15, 20, 598, 1.96), (473.15, 40, 684, 1.61)]),
        (5, 5, [(293.15, 40, 597, -0.08), (473.15, 40, 669, 2.30)]),
        (3, 2, [(293.15, 20, 595, 1.60), (473.15, 40, 679, 2.27)]),
        (10, 5, [(293.15, 20, 574, 2.14), (473.15, 40, 652, 3.42)]),
        (10, 10, [(293.15, 20, 570, 1.63), (473.15, 40, 646, 3.05)]),
    ]
    mixtures = []
    for mg_cl2, mg_so4, points in selected:
        mixtures.append({
            "components": [
                {"formula": "MgCl2", "massPercent": mg_cl2},
                {"formula": "MgSO4", "massPercent": mg_so4},
            ],
            "points": [
                {
                    "temperatureK": temperature,
                    "pressureMPa": pressure,
                    "thermalConductivity": printed / 1000,
                    "deltaTimes1e3": delta,
                }
                for temperature, pressure, printed, delta in points
            ],
        })
    return _checkpoint_file(
        "magomedov-1998-checkpoints",
        "Magomedov1998",
        "48-54",
        {
            "id": "3",
            "pages": "50",
            "equation": "2",
            "mixtures": mixtures,
        },
        [
            "Printed formula (2) results from Table 3. thermalConductivity is W/(m·K); the printed 598 is 5.98e-1.",
            "deltaTimes1e3 is the locked difference, on the printed ×10³ scale, between this formula and that printed cell.",
            "Two cells are kept for each mixture. The other calculated columns need a water conductivity, a density, or a pressure that is not printed.",
        ],
    )


def mohamad_checkpoints() -> dict[str, Any]:
    """Table 4, formula (5). The first column is the saturation line."""
    temperatures = [293.15, 313.15, 333.15, 353.15, 373.15, 393.15, 423.15, 473.15]
    grids = [
        (
            [("NaCl", 2), ("MgCl2", 2), ("CaCl2", 1)],
            [
                [593, 602, 610, 618, 626, 634],
                [623, 632, 640, 649, 657, 664],
                [644, 653, 661, 670, 679, 687],
                [660, 669, 679, 688, 696, 705],
                [670, 680, 691, 700, 709, 718],
                [679, 690, 701, 712, 721, 731],
                [676, 689, 701, 712, 723, 733],
                [654, 670, 687, 700, 714, 726],
            ],
        ),
        (
            [("NaCl", 4), ("MgCl2", 4), ("CaCl2", 2)],
            [
                [585, 593, 601, 608, 615, 622],
                [615, 622, 631, 638, 646, 652],
                [635, 643, 651, 658, 666, 672],
                [652, 660, 669, 676, 685, 692],
                [662, 671, 681, 688, 697, 704],
                [667, 677, 687, 696, 704, 712],
                [667, 679, 690, 700, 710, 719],
                [646, 661, 676, 690, 702, 713],
            ],
        ),
        (
            [("NaCl", 5), ("MgCl2", 5), ("CaCl2", 5)],
            [
                [579, 587, 594, 601, 607, 614],
                [608, 615, 623, 630, 637, 643],
                [629, 636, 644, 652, 658, 664],
                [645, 652, 661, 668, 675, 682],
                [654, 663, 671, 679, 686, 693],
                [660, 669, 678, 686, 694, 702],
                [660, 671, 681, 690, 700, 708],
                [639, 653, 668, 680, 691, 702],
            ],
        ),
    ]
    mixtures = []
    for components, rows in grids:
        mixtures.append({
            "components": [{"formula": formula, "massPercent": mass} for formula, mass in components],
            "points": [
                {"temperatureK": temperature, "thermalConductivity": [value / 1000 for value in row]}
                for temperature, row in zip(temperatures, rows, strict=True)
            ],
        })
    state_count = sum(len(point["thermalConductivity"]) for mixture in mixtures for point in mixture["points"])
    if state_count != 144:
        raise RuntimeError(f"Mohamad Table 4 count is {state_count}, expected 144")
    return _checkpoint_file(
        "mohamad-jawad-2022-checkpoints",
        "MohamadJawad2022",
        "851-866",
        {
            "id": "4",
            "pages": "859",
            "equation": "5",
            "pressureColumns": ["Ps", "20", "40", "60", "80", "100"],
            "mixtures": mixtures,
        },
        [
            "Printed formula (5) results. thermalConductivity is W/(m·K); the printed 593 is 5.93e-1.",
            "pressureColumns follow the table. Ps is the saturation line, 0.1–2 MPa. The other labels are MPa.",
            "Formula (5) still needs lambda_W(P,T). That water conductivity is not printed, so this file is the author's grid and not yet a closed comparison.",
            "Table 2 is Riedel's formula (1) conductivity at 293 K. It is not a measurement table and is not stored.",
        ],
    )


def write_datasets() -> None:
    _dump(SOLUTION / "wang2012" / "thermal-conductivity.json", wang_document())
    _dump(SOLUTION / "magomedov1998" / "coefficients.json", magomedov_coefficients())
    _dump(SOLUTION / "magomedov1998" / "measurements.json", magomedov_measurements())
    _dump(SOLUTION / "magomedov1998" / "checkpoints.json", magomedov_checkpoints())
    _dump(SOLUTION / "mohamad2022" / "conductivity-viscosity.json", mohamad_document())
    _dump(SOLUTION / "mohamad2022" / "checkpoints.json", mohamad_checkpoints())


if __name__ == "__main__":
    write_datasets()
