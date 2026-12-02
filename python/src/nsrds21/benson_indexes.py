"""Benson / formula subscript indexes for NSRDS-21 exports.

Source-wide rule for subscripts:

- **Digit** subscripts are normal chemical-formula indexes → write juxtaposed
  (``H2``, ``H3``, ``CH3``, ``(H)3``, ``C2H5``), never ``H_2`` / ``CH_3``.
- **Letter** subscripts are Benson group centers → keep ASCII underscore indexes
  (``C_B``, ``C_d``, ``C_t``, ``C_a``, ``N_I``, ``N_A``). Flattened ``CB``/``Cd``
  must not appear (reads like an element formula).

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import re
from typing import Any


_CENTER_REPAIRS: tuple[tuple[str, str], ...] = (
    (r"(?<![A-Za-z0-9_])CB(?![A-Za-z0-9_])", "C_B"),
    (r"(?<![A-Za-z0-9_])Cd(?![A-Za-z0-9_])", "C_d"),
    (r"(?<![A-Za-z0-9_])Ct(?![A-Za-z0-9_])", "C_t"),
    (r"(?<![A-Za-z0-9_])Ca(?![A-Za-z0-9_])", "C_a"),
    (r"(?<![A-Za-z0-9_])NI(?![A-Za-z0-9_])", "N_I"),
    (r"(?<![A-Za-z0-9_])NA(?![A-Za-z0-9_])", "N_A"),
)
# Undo digit underscores: CH_3 → CH3, (H)_2 → (H)2 (leave C_B alone).
_DIGIT_UNDERSCORE = re.compile(r"_(\d+)")
_TAG = re.compile(r"<[^>]+>")


class BensonIndexes:
    """Static helpers: digit formula indexes vs letter Benson centers."""

    @staticmethod
    def sub_html_to_index(inner: str) -> str:
        """Map a ``<sub>`` body: digits juxtaposed, letters as ``_X``."""
        body = _TAG.sub("", inner or "").strip()
        if not body:
            return ""
        if re.fullmatch(r"\d+", body):
            return body
        if re.fullmatch(r"[A-Za-z]+", body):
            return f"_{body}"
        if re.fullmatch(r"[A-Za-z0-9]+", body):
            return f"_{body}"
        return "_{" + body + "}"

    @staticmethod
    def normalize(value: str, *, tight_dashes: bool = False) -> str:
        """Repair letter centers; emit digit formula indexes without underscores."""
        text = value or ""
        if not text:
            return text
        if tight_dashes:
            text = re.sub(r"\s*-\s*", "-", text)
            text = re.sub(r"\s+", " ", text).strip()
            text = text.rstrip(" |").strip()
        for pattern, repl in _CENTER_REPAIRS:
            text = re.sub(pattern, repl, text)
        text = _DIGIT_UNDERSCORE.sub(r"\1", text)
        return text

    @staticmethod
    def normalize_group_label(value: str) -> str:
        """Normalize a table group/ring/radical label (tight spacing)."""
        return BensonIndexes.normalize(value, tight_dashes=True)

    @staticmethod
    def normalize_tree(obj: Any) -> Any:
        """Recursively normalize every string in a JSON-like structure."""
        if isinstance(obj, dict):
            return {k: BensonIndexes.normalize_tree(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [BensonIndexes.normalize_tree(v) for v in obj]
        if isinstance(obj, str):
            return BensonIndexes.normalize(obj)
        return obj
