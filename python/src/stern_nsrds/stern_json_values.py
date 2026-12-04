"""Normalize Stern OCR cell / formula strings to typed JSON values.

Table ``rows`` use JSON numbers (not numeric strings). Formulas and captions
are plain text — no TeX ``\\text{}``, ``\\times``, ``\\Delta``, etc.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from typing import Any, Optional, Union

JsonScalar = Union[str, int, float, None]

_TEXT_CMD = re.compile(r"\\text\{([^}]*)\}")
_MATH_CMD = re.compile(r"\\[a-zA-Z]+\{([^}]*)\}")
_BARE_CMD = re.compile(r"\\[a-zA-Z]+")
_SCI = re.compile(
    r"^\s*(?P<a>[+-]?\d+(?:\.\d+)?)\s*(?:\\times|×|x)\s*10\s*(?:\^)?\s*"
    r"\{?(?P<e>-?\d+)\}?\s*$",
    re.I,
)
_PLAIN_NUM = re.compile(r"^\s*[+-]?\d+(?:\.\d+)?\s*$")
_DELTA = re.compile(r"\\Delta|Δ")


class SternJsonValues:
    """Static helpers: detex strings and coerce table cells to JSON scalars."""

    @staticmethod
    def detex(value: str) -> str:
        """Strip TeX commands; keep readable plain text."""
        text = value.replace("−", "-").replace("–", "-")
        # Surya HTML often emits literal ``\\command`` (doubled backslash).
        while "\\\\" in text:
            text = text.replace("\\\\", "\\")
        text = _TEXT_CMD.sub(r"\1", text)
        # \frac{a}{b} before generic \{…\} stripping
        text = re.sub(
            r"\\frac\{([^{}]+)\}\{([^{}]+)\}",
            r"(\1)/(\2)",
            text,
        )
        text = _MATH_CMD.sub(r"\1", text)
        # Keep common Stern math tokens before stripping bare TeX commands
        for tex, plain in (
            ("\\rightarrow", "→"),
            ("\\leftarrow", "←"),
            ("\\leftrightarrow", "↔"),
            ("\\rightleftharpoons", "⇌"),
            ("\\leftrightharpoons", "⇌"),
            ("\\simeq", "≃"),
            ("\\approx", "≈"),
            ("\\equiv", "≡"),
            ("\\exp", "exp"),
            ("\\ln", "ln"),
            ("\\log", "log"),
            ("\\sin", "sin"),
            ("\\cos", "cos"),
            ("\\alpha", "α"),
            ("\\beta", "β"),
            ("\\gamma", "γ"),
            ("\\delta", "δ"),
            ("\\nu", "ν"),
            ("\\theta", "θ"),
            ("\\times", "x"),
            ("\\cdot", "x"),
            ("\\circ", ""),
            ("^\\circ", ""),
        ):
            text = text.replace(tex, plain)
        text = _DELTA.sub("Delta ", text)
        text = _BARE_CMD.sub("", text)
        text = text.replace("{", "").replace("}", "")
        text = text.replace("^", "")
        # Collapse TeX digit / phase subscripts: Na_2 → Na2, _(c) → (c).
        # Keep letter subscripts like G_T.
        text = re.sub(r"_(\d+)", r"\1", text)
        text = re.sub(r"_\(([^)]*)\)", r"(\1)", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    @staticmethod
    def cell(value: str) -> JsonScalar:
        """Coerce one table cell to ``null`` / number / cleaned string."""
        raw = (value or "").strip()
        if not raw:
            return None
        cleaned = SternJsonValues.detex(raw)
        if not cleaned:
            return None
        sci = _SCI.match(cleaned) or _SCI.match(raw.replace("−", "-"))
        if sci:
            try:
                return float(sci.group("a")) * (10.0 ** int(sci.group("e")))
            except (ValueError, OverflowError):
                return cleaned
        # Allow trailing sub-digit glue already flattened by HTML→text
        if _PLAIN_NUM.match(cleaned):
            try:
                num = float(cleaned)
            except ValueError:
                return cleaned
            if num.is_integer() and abs(num) < 1e15 and "." not in cleaned:
                return int(num)
            return num
        return cleaned

    @staticmethod
    def row(cells: list[str]) -> list[JsonScalar]:
        return [SternJsonValues.cell(c) for c in cells]

    @staticmethod
    def rows(table_rows: list[list[str]]) -> list[list[JsonScalar]]:
        return [SternJsonValues.row(r) for r in table_rows]

    @staticmethod
    def formula_token(value: Optional[str]) -> Optional[str]:
        """Plain chemical formula token (``Na2CO3``), or None."""
        if not value:
            return None
        plain = SternJsonValues.detex(value)
        plain = plain.replace("_", "")
        plain = re.sub(r"[^A-Za-z0-9()]", "", plain)
        # Drop empty paren pairs left by phase markers
        plain = plain.replace("()", "")
        return plain or None

    @staticmethod
    def normalize_block(block: dict[str, Any]) -> dict[str, Any]:
        """Return a copy with detexed ``text`` and typed ``rows``."""
        out = dict(block)
        if isinstance(out.get("text"), str):
            out["text"] = SternJsonValues.detex(out["text"])
        if isinstance(out.get("rows"), list):
            typed: list[list[JsonScalar]] = []
            for row in out["rows"]:
                if isinstance(row, list):
                    typed.append(
                        [
                            SternJsonValues.cell(str(c) if c is not None else "")
                            if not isinstance(c, (int, float)) and c is not None
                            else c
                            for c in row
                        ]
                    )
            out["rows"] = typed
        return out
