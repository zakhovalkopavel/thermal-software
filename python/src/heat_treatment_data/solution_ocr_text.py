"""
heat_treatment_data.solution_ocr_text — tokens shared by the solution parsers.

A formula with a broken nitrate or nitrite subscript is not stored.
Surya often wraps salts in ``\\text{...}``; that markup is removed here.

Refs:
  docs/DATASET_ORGANIZATION.md
  docs/scripts/OCR_POLICY.md
"""

from __future__ import annotations

import re

_FORMULA = re.compile(r"^[A-Z(][A-Za-z0-9()]+$")
_NOT_A_FORMULA = {
    "table", "electrolyte", "range", "from", "continued", "temperature", "salt",
    "coefficients", "equation", "where", "example", "using", "system", "ion",
}
_FLOAT = re.compile(r"[+-]?(?:\d+\.\d+|\d+\.)")
_NUMBER = re.compile(r"[+-]?(?:\d+\.\d+|\d+\.|\d+)")
_POWER = re.compile(r"10\s*\^\s*\{?\s*([+-]?\d+)\s*\}?")
_TEXT = re.compile(r"\\text\{([^{}]*)\}")
_MATH = re.compile(r"\\[a-zA-Z]+|[{}]|\\")


class SolutionOcrText:
    """Printed tokens. Scales that are on the line are applied here."""

    @staticmethod
    def latex_plain(token: str) -> str:
        """Turn ``\\text{NaCl}`` / ``\\text{NH}_4`` into a formula token."""
        text = token.strip()
        while True:
            updated = _TEXT.sub(r"\1", text)
            if updated == text:
                break
            text = updated
        text = text.replace(r"\_", "_")
        text = re.sub(r"_\{([^{}]+)\}", r"\1", text)
        text = re.sub(r"_(\d+)", r"\1", text)
        text = _MATH.sub("", text)
        return text.strip()

    @staticmethod
    def formula(token: str) -> str | None:
        plain = SolutionOcrText.latex_plain(token)
        if not _FORMULA.fullmatch(plain):
            return None
        if plain.lower() in _NOT_A_FORMULA:
            return None
        # W0 / A(0) / W2i coefficient labels are not salts.
        if re.fullmatch(r"[WA](?:\(\d+\)|\d+[a-zA-Z]*)?", plain):
            return None
        if not re.search(r"\d|\(|[A-Z].*[A-Z]", plain) and len(plain) > 3:
            return None
        # NaCl / KOH / HF have no digit; two element capitals are enough.
        if not re.search(r"\d|\(|[a-z]|[A-Z].*[A-Z]", plain):
            return None
        if re.search(r"NO(?![23])", plain):
            return None
        return plain

    @staticmethod
    def floats(text: str) -> list[float]:
        """Decimals only, so a printed range such as ``0-35`` is not a coefficient."""
        return [float(match.group()) for match in _FLOAT.finditer(text)]

    @staticmethod
    def numbers(text: str) -> list[float]:
        """Decimals and whole numbers, for a temperature header or a grid cell."""
        # Surya sometimes drops the point: ``0407`` was printed ``0.407``.
        # Do not touch decimals such as ``4.0640``.
        normalized = re.sub(r"(?<![\d.])0(\d{3})(?!\d)", r"0.\1", text)
        return [float(match.group()) for match in _NUMBER.finditer(normalized)]

    @staticmethod
    def header_powers(header: str) -> list[int] | None:
        """Powers in a ``× 10^n`` header. ``None`` means the header printed no power."""
        powers = [int(match) for match in _POWER.findall(header)]
        if not powers:
            return None
        return powers

    @staticmethod
    def column_powers(header: str, count: int) -> list[int] | None:
        """One power per coefficient. Extra trailing powers (S, Δ) are dropped."""
        powers = SolutionOcrText.header_powers(header)
        if powers is None:
            return [0] * count
        if len(powers) == 1:
            return [powers[0]] * count
        if len(powers) == count:
            return powers
        if len(powers) > count:
            return powers[:count]
        # Table 4.1: B1 has no power, B2–B4 share 10^2.
        return [0] * (count - len(powers)) + powers

    @staticmethod
    def times_ten(printed: float, power: int) -> float:
        """``printed`` is ``value × 10^power``."""
        return printed * 10.0 ** (-power)
