"""
heat_treatment_data.zemaitis_parameter_tables — Zemaitis coefficient tables.

Reads Surya ``page-NNNN.txt`` for the activity-parameter appendices and builds
``solution-property-correlation`` records. Printed numbers are stored as
printed. A column that is a scaled β keeps that scale in ``auxiliaries``
instead of being divided through. Guggenheim's multi-column β table and
Appendix B continuation lines are not promoted.

Refs:
  [97] Zemaitis1986
"""

from __future__ import annotations

import re
from pathlib import Path

from references import RefKey

# 25 °C as printed (298.15 K) on the Bromley and Chen table captions.
_T_25_K = 298.15

_PITZER = range(204, 213)
_DERIV = range(213, 216)
_BROMLEY = range(195, 200)
_MEISSNER = range(200, 203)
_CHEN = range(216, 220)

_NUM = r"[-+]?(?:\d+\.\d+|\d+\.?|\.\d+)"
_SLOT = re.compile(
    rf"(?<![A-Za-z0-9.)_^{{\\}}/])(?:---|--|\?|{_NUM}|\(?{_NUM}\)?|[abcdou])(?![A-Za-z0-9])",
    re.I,
)
_VALUE = re.compile(
    rf"(?<![A-Za-z0-9.)_^{{\\}}/])\(?{_NUM}\)?(?![A-Za-z0-9])",
)
_RANGE = re.compile(
    r"(?:(?<=\s)|^)(\d*\.\d+|\d+)-(-?\d*\.\d+|-?\d+\.?)"
)
_I_LIMIT = re.compile(r"I\s*=\s*(\d+(?:\.\d+)?)", re.I)
_CHARGE = re.compile(r"(\d)\s*-\s*(\d)")
_POWERS = re.compile(r"10\^\{?(\d+)\}?")


def _clean(raw: str) -> str:
    text = re.sub(r"\\text\{([^}]*)\}", r"\1", raw)
    text = re.sub(r"\\[A-Za-z]+", "", text)
    text = re.sub(r"[_^{}\\]", "", text)
    text = re.sub(r"\s+", " ", text).strip(" .,;:")
    return text


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "row"


def _as_float(token: str) -> float | None:
    if token in {"---", "--", "?"} or re.fullmatch(r"[abcdou]", token, re.I):
        return None
    return float(token.strip("()"))


def _suffix_slots(line: str) -> tuple[str, list[str]]:
    """Species plus the trailing value / missing / quality tokens."""
    matches = list(_SLOT.finditer(line))
    end = len(line.rstrip())
    slots: list[str] = []
    for match in reversed(matches):
        if line[match.end():end].strip():
            break
        slots.append(match.group())
        end = match.start()
    slots.reverse()
    return line[:end].strip(), slots


def _is_header(line: str) -> bool:
    low = line.lower()
    return (
        "\\beta" in line
        or "β" in line
        or "\\tau" in line
        or "tau_" in low
        or "kg/mole" in low
        or low.startswith("species")
        or "electrolyte q " in low
        or low.startswith("cation")
        or low.startswith("from:")
        or low.startswith("table ")
        or low.startswith("appendix")
        or low.startswith("key:")
        or "standard deviation" in low
    )


class ZemaitisParameterTables:
    """Parse the Surya dumps of appendices 4.2–4.6 into correlation records."""

    @staticmethod
    def parse_dir(ocr_dir: Path) -> list[dict]:
        """Read the known table pages. Missing pages are omitted, not invented."""
        pages: dict[int, str] = {}
        for number in (
            * _PITZER,
            * _DERIV,
            * _BROMLEY,
            * _MEISSNER,
            * _CHEN,
        ):
            path = ocr_dir / f"page-{number:04d}.txt"
            if path.is_file():
                pages[number] = path.read_text(encoding="utf-8")
        return ZemaitisParameterTables.parse_pages(pages)

    @staticmethod
    def parse_pages(pages: dict[int, str]) -> list[dict]:
        """Parse already-loaded page texts keyed by PDF page."""
        records: list[dict] = []
        used: set[str] = set()
        header = ""
        charge = ""
        bromley_ions = False
        bromley_limits: list[tuple[str, float]] = []
        bromley_default_i = 6.0
        powers: list[int] = []
        for page in sorted(pages):
            kind = _kind(page)
            if kind is None:
                continue
            for raw in pages[page].splitlines():
                line = raw.strip()
                if not line or re.fullmatch(r"\d{1,3}", line):
                    continue
                if kind == "bromley":
                    bromley_ions, bromley_limits, bromley_default_i = _bromley_state(
                        line,
                        bromley_ions,
                        bromley_limits,
                        bromley_default_i,
                    )
                charge = _charge_of(line) or charge
                if _is_header(line):
                    header = line
                    powers = [int(n) for n in _POWERS.findall(line)]
                    continue
                if kind == "meissner":
                    row = _meissner_row(line, page, charge, used)
                elif kind == "bromley":
                    row = _bromley_rows(
                        line, page, bromley_ions, bromley_limits, used,
                    )
                elif "range" in header.lower() and _RANGE.search(line):
                    row = _range_row(line, page, header, charge, used)
                else:
                    row = _beta_row(line, page, kind, header, charge, powers, used)
                if row:
                    records.extend(row if isinstance(row, list) else [row])
        return records


def _kind(page: int) -> str | None:
    if page in _PITZER:
        return "pitzer"
    if page in _DERIV:
        return "derivative"
    if page in _BROMLEY:
        return "bromley"
    if page in _MEISSNER:
        return "meissner"
    if page in _CHEN:
        return "chen"
    return None


def _charge_of(line: str) -> str:
    match = _CHARGE.search(line)
    if not match:
        return ""
    if not re.search(r"table|electrolyte|salts|type", line, re.I):
        return ""
    return f"{match.group(1)}-{match.group(2)}"


def _bromley_state(
    line: str,
    ions: bool,
    limits: list[tuple[str, float]],
    default_i: float,
) -> tuple[bool, list[tuple[str, float]], float]:
    if re.search(r"individual ion|^cation\b", line, re.I):
        ions = True
    caption = _I_LIMIT.search(line)
    if caption and "table 1" in line.lower():
        default_i = float(caption.group(1))
    if re.search(r"\d-\d\s+salts", line, re.I):
        found: list[tuple[str, float]] = []
        for part in re.split(r"(?=\d-\d\s+salts)", line, flags=re.I):
            cm = re.search(r"(\d)\s*-\s*(\d)\s+salts", part, re.I)
            im = _I_LIMIT.search(part)
            if cm:
                charge = f"{cm.group(1)}-{cm.group(2)}"
                found.append((charge, float(im.group(1)) if im else default_i))
        if found:
            limits = found
    return ions, limits, default_i


def _new_id(prefix: str, solute: str, page: int, used: set[str]) -> str:
    base = f"zemaitis-{prefix}-{_slug(solute)}"
    if base not in used:
        used.add(base)
        return base
    alt = f"{base}-p{page}"
    n = 2
    while alt in used:
        alt = f"{base}-p{page}-{n}"
        n += 1
    used.add(alt)
    return alt


def _finish(
    *,
    prefix: str,
    solute: str,
    prop: str,
    equation: str,
    coefficients: dict[str, float],
    page: int,
    units: dict[str, str],
    concentration_max: float,
    used: set[str],
    temperature_k: float | None = None,
    auxiliaries: dict | None = None,
) -> dict:
    valid: dict[str, float] = {
        "concentrationMin": 0.0,
        "concentrationMax": concentration_max,
    }
    if temperature_k is not None:
        valid["temperatureMin"] = temperature_k
        valid["temperatureMax"] = temperature_k
    doc: dict = {
        "format": {"id": "solution-property-correlation", "version": 1},
        "id": _new_id(prefix, solute, page, used),
        "solute": solute,
        "property": prop,
        "equation": equation,
        "coefficients": coefficients,
        "validRange": valid,
        "units": units,
        "confidence": "fitted",
        "basis": {"ref": RefKey.Zemaitis1986.value, "page": page},
    }
    if auxiliaries:
        doc["auxiliaries"] = auxiliaries
    return doc


def _species_ok(name: str) -> bool:
    if not name or not re.search(r"[A-Za-z]", name):
        return False
    low = name.lower()
    blocked = ("species", "table", "appendix", "from", "electrolyte", "cation", "anion")
    return not any(low == word or low.startswith(word + " ") for word in blocked)


def _beta_row(
    line: str,
    page: int,
    kind: str,
    header: str,
    charge: str,
    powers: list[int],
    used: set[str],
) -> dict | None:
    species, slots = _suffix_slots(line)
    name = _clean(species)
    if not _species_ok(name) or len(slots) < 4:
        return None
    quality = ""
    if re.fullmatch(r"[abcdou]", slots[-1], re.I) and len(slots) >= 5:
        quality = slots[-1].lower()
        slots = slots[:-1]
    values = [_as_float(token) for token in slots]
    partial = "\\partial" in header or "∂" in header
    beta2 = "beta_2" in header or "\\beta_2" in header or "β_2" in header
    aux: dict = {"appendix": _appendix(kind), "columnHeader": header[:240]}
    if charge:
        aux["chargeType"] = charge
    if powers:
        aux["printedTimes10To"] = powers
    if quality:
        aux["sigmaQuality"] = quality
    if kind == "chen":
        if len(values) != 4 or any(v is None for v in values):
            return None
        tau_mca, tau_cam, sigma, max_m = values
        assert tau_mca is not None and tau_cam is not None and sigma is not None and max_m is not None
        return _finish(
            prefix="chen-tau",
            solute=name,
            prop="chenTau",
            equation="Appendix 4.6 Chen τ(m,ca) and τ(ca,m) at 298.15 K",
            coefficients={"tauMca": tau_mca, "tauCam": tau_cam, "sigma": sigma},
            page=page,
            units={"concentration": "mol/kg", "sigma": "1"},
            concentration_max=max_m,
            used=used,
            temperature_k=_T_25_K,
            auxiliaries=aux,
        )
    if partial and beta2 and len(values) >= 5:
        d0, d1, d2, dc, max_m = values[:5]
        if d0 is None or max_m is None:
            return None
        coeffs = {"dBeta0dT": d0}
        if d1 is not None:
            coeffs["dBeta1dT"] = d1
        if d2 is not None:
            coeffs["dBeta2dT"] = d2
        if dc is not None:
            coeffs["dCPhidT"] = dc
        return _finish(
            prefix="pitzer-dbeta-dt",
            solute=name,
            prop="pitzerBetaDerivative",
            equation="Appendix 4.5 Pitzer ∂β/∂T, printed column values",
            coefficients=coeffs,
            page=page,
            units={"concentration": "mol/kg"},
            concentration_max=max_m,
            used=used,
            auxiliaries=aux,
        )
    if partial and len(values) >= 4 and not beta2:
        d0, d1, dc, max_m = values[:4]
        if d0 is None or max_m is None:
            return None
        coeffs = {"dBeta0dT": d0}
        if d1 is not None:
            coeffs["dBeta1dT"] = d1
        if dc is not None:
            coeffs["dCPhidT"] = dc
        return _finish(
            prefix="pitzer-dbeta-dt",
            solute=name,
            prop="pitzerBetaDerivative",
            equation="Appendix 4.5 Pitzer ∂β/∂T, printed column values",
            coefficients=coeffs,
            page=page,
            units={"concentration": "mol/kg"},
            concentration_max=max_m,
            used=used,
            auxiliaries=aux,
        )
    if len(values) < 4 or values[0] is None or values[1] is None or values[3] is None:
        return None
    beta0, beta1, c_phi, max_m = values[0], values[1], values[2], values[3]
    assert beta0 is not None and beta1 is not None and max_m is not None
    sigma = values[4] if len(values) > 4 else None
    coeffs = {"beta0": beta0, "beta1": beta1}
    if c_phi is not None:
        coeffs["cPhi"] = c_phi
    if sigma is not None:
        coeffs["sigma"] = sigma
    return _finish(
        prefix="pitzer-beta",
        solute=name,
        prop="pitzerBeta",
        equation="Appendix 4.4 Pitzer β0, β1, Cφ as printed in the column header",
        coefficients=coeffs,
        page=page,
        units={"concentration": "mol/kg"},
        concentration_max=max_m,
        used=used,
        auxiliaries=aux,
    )


def _range_row(
    line: str,
    page: int,
    header: str,
    charge: str,
    used: set[str],
) -> dict | None:
    match = _RANGE.search(line)
    if not match:
        return None
    sigma_match = re.search(rf"({_NUM})\s*$", line[match.end():])
    if not sigma_match:
        return None
    species, slots = _suffix_slots(line[:match.start()])
    name = _clean(species)
    if not _species_ok(name) or len(slots) < 3:
        return None
    values = [_as_float(token) for token in slots]
    if values[0] is None or values[1] is None:
        return None
    coeffs: dict[str, float] = {"beta0": values[0], "beta1": values[1]}
    if len(values) > 2 and values[2] is not None:
        coeffs["beta2"] = values[2]
    if len(values) > 3 and values[3] is not None:
        coeffs["cPhi"] = values[3]
    coeffs["sigma"] = float(sigma_match.group(1))
    aux: dict = {
        "appendix": "4.4",
        "columnHeader": header[:240],
        "molalityMin": float(match.group(1)),
        "molalityMax": float(match.group(2)),
    }
    if charge:
        aux["chargeType"] = charge
    return _finish(
        prefix="pitzer-beta",
        solute=name,
        prop="pitzerBeta",
        equation="Appendix 4.4 Pitzer 2–2 β0, β1, β2, Cφ; range is molality",
        coefficients=coeffs,
        page=page,
        units={"concentration": "mol/kg"},
        concentration_max=float(match.group(2)),
        used=used,
        auxiliaries=aux,
    )


def _meissner_row(line: str, page: int, charge: str, used: set[str]) -> dict | None:
    match = re.match(
        rf"^(?P<name>.+?)\s+(?P<q>{_NUM})\s+(?P<key>[abcdou])\s*$",
        line,
        re.I,
    )
    if not match:
        return None
    name = _clean(match.group("name"))
    if not _species_ok(name):
        return None
    aux: dict = {
        "appendix": "4.3",
        "maximumIKey": match.group("key").lower(),
        "equationRef": "4.46",
    }
    if charge:
        aux["chargeType"] = charge
    return _finish(
        prefix="meissner-q",
        solute=name,
        prop="meissnerQ",
        equation=(
            "Appendix 4.3 Meissner q for equation (4.46). "
            "The printed maximum-I key is auxiliaries.maximumIKey; "
            "these pages do not give that key as a molality."
        ),
        coefficients={"q": float(match.group("q"))},
        page=page,
        units={"q": "1"},
        concentration_max=0.0,
        used=used,
        auxiliaries=aux,
    )


def _bromley_body(line: str) -> str:
    """Drop a column heading that Surya left on the same line as a salt."""
    text = re.sub(r"^I\s*=\s*\d+(?:\.\d+)?m\s+", "", line, flags=re.I)
    text = re.sub(r"^\d\s*-\s*\d\s+salts\s+", "", text, flags=re.I)
    text = re.sub(r"\s+\d\s*-\s*\d\s+salts\s*$", "", text, flags=re.I)
    return text.strip()


def _bromley_rows(
    line: str,
    page: int,
    ions: bool,
    limits: list[tuple[str, float]],
    used: set[str],
) -> list[dict]:
    body = _bromley_body(line)
    values = list(_VALUE.finditer(body))
    if len(values) < 2 or len(values) % 2:
        return []
    rows: list[dict] = []
    cursor = 0
    pair_index = 0
    for index in range(0, len(values), 2):
        name = _clean(body[cursor:values[index].start()])
        cursor = values[index + 1].end()
        if not _species_ok(name):
            pair_index += 1
            continue
        first = _as_float(values[index].group())
        second = _as_float(values[index + 1].group())
        if first is None or second is None:
            pair_index += 1
            continue
        if ions:
            aux = {"appendix": "4.2", "parameterKind": "ion"}
            rows.append(
                _finish(
                    prefix="bromley-ion",
                    solute=name,
                    prop="bromleyIon",
                    equation="Appendix 4.2 Bromley ion B and δ at 25 °C. B = B+ + B- + δ+ δ-",
                    coefficients={"B": first, "delta": second},
                    page=page,
                    units={"B": "kg/mol", "delta": "1"},
                    concentration_max=0.0,
                    used=used,
                    temperature_k=_T_25_K,
                    auxiliaries=aux,
                )
            )
        else:
            # Two salts on one line sit under the two column headings.
            # One salt is a wrapped column, so that heading is not its range.
            paired = len(values) == 4 and len(limits) >= 2
            charge, limit = ("", 0.0)
            if paired:
                charge, limit = limits[min(pair_index, len(limits) - 1)]
            aux: dict = {"appendix": "4.2"}
            if paired:
                aux["concentrationBasis"] = "ionic strength"
            else:
                aux["ionicStrengthLimit"] = (
                    "not stored; this OCR line has no column heading"
                )
            if charge:
                aux["chargeType"] = charge
            equation = "Appendix 4.2 Bromley B at 25 °C"
            if not paired:
                equation += ". Ionic-strength limit is not stored: the OCR line has no column heading."
            rows.append(
                _finish(
                    prefix="bromley-b",
                    solute=name,
                    prop="bromleyB",
                    equation=equation,
                    coefficients={"B": first, "sigma": second},
                    page=page,
                    units={"B": "kg/mol", "sigma": "1", "concentration": "mol/kg"},
                    concentration_max=limit,
                    used=used,
                    temperature_k=_T_25_K,
                    auxiliaries=aux,
                )
            )
        pair_index += 1
    return rows


def _appendix(kind: str) -> str:
    return {
        "pitzer": "4.4",
        "derivative": "4.5",
        "bromley": "4.2",
        "meissner": "4.3",
        "chen": "4.6",
    }[kind]
