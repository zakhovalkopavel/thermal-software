"""Parse a printed axis label into a number.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import re

_NUMBER = re.compile(r"^[−–-]?(\d+(?:[.,]\d+)?)$")
_SCIENCE = re.compile(
    r"^[−–-]?(\d+(?:[.,]\d+)?)[x×*]10\^?([−–-]?\d+)$",
    re.I,
)
# Tesseract often glues a curly quote or comma onto a tick (e.g. ‘100, ‚60).
_OCR_JUNK = "‘’'`´‚„\"“”"


class HandbookAxisNumber:
    """Axis tick text → float. Rejects a bare leading-zero integer."""

    @staticmethod
    def parse(text: str) -> float | None:
        token = (
            text.strip()
            .lstrip(_OCR_JUNK)
            .rstrip(_OCR_JUNK)
            .replace("−", "-")
            .replace("–", "-")
            .replace(">", "x")
            .replace("×", "x")
            .replace(" ", "")
        )
        if token.endswith("."):
            token = token[:-1]
        science = _SCIENCE.match(token)
        if science is not None:
            mantissa = float(science.group(1).replace(",", "."))
            exponent = int(science.group(2).replace("−", "-").replace("–", "-"))
            sign = -1.0 if token.startswith("-") else 1.0
            return sign * mantissa * (10 ** exponent)
        token = token.replace(",", ".")
        match = _NUMBER.match(token)
        if match is None:
            return None
        digits = match.group(1)
        if digits.startswith("0") and "." not in digits and len(digits) > 1:
            return None
        sign = -1.0 if token.startswith("-") else 1.0
        return sign * float(digits)
