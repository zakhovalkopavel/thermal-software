"""
decomposition_estimation.compound_identity — Match helpers for Td estimate writers.

Normalizes formulas to Hill (via chemical_formula), expands Stern metal section
names to ``"{Metal} carbonate|sulfate"``, and splits NSRDS-21 title aliases.
"""
from __future__ import annotations

import re
from typing import Optional

from chemical_formula.formula_elements import formula_elements
from chemical_formula.hill_formula import hill_formula

_FORMULA_NOISE = re.compile(r"[^A-Za-z0-9()]")
_OCR_AL2SO43 = re.compile(r"^([A-Z][a-z]?)2SO43$")
# Trailing synonym only: "Chloroethane (ethyl chloride)" — not mid-name "Cobalt(II) …".
_TRAILING_PAREN = re.compile(r"^(.+?)\s*\(([^)]+)\)\s*$")
_OXIDATION_STATE = re.compile(r"^(?:[IVX]+|[0-9]+[+-]?)$", re.I)
_STERN7_REFS = frozenset({"SternNSRDS7", "sternnsrds7"})
_STERN30_REFS = frozenset({"SternNSRDS30", "sternnsrds30"})


class CompoundIdentity:
    """Static identity helpers for NSRDS-21 / Stern catalogue matching."""

    @staticmethod
    def hill_key(formula: Optional[str]) -> Optional[str]:
        """Return Hill notation, or None when the string is not a parseable formula."""
        repaired = CompoundIdentity.repair_formula(formula)
        if not repaired:
            return None
        try:
            return hill_formula(formula_elements(repaired))
        except ValueError:
            return None

    @staticmethod
    def repair_formula(formula: Optional[str]) -> Optional[str]:
        """Strip noise and fix known OCR collapsed forms such as ``Al2SO43`` → ``Al2(SO4)3``."""
        if not formula:
            return None
        text = _FORMULA_NOISE.sub("", str(formula).strip())
        if not text:
            return None
        # Element / section titles mistaken for formulas ("Calcium", "Cerium").
        if text.isalpha() and len(text) > 2 and text[0].isupper() and text[1:].islower():
            return None
        match = _OCR_AL2SO43.fullmatch(text)
        if match:
            return f"{match.group(1)}2(SO4)3"
        return text

    @staticmethod
    def name_aliases(*names: Optional[str]) -> frozenset[str]:
        """Casefolded aliases: full string + trailing parenthetical synonym only."""
        out: set[str] = set()
        for raw in names:
            if not raw:
                continue
            text = str(raw).strip().lstrip("*").rstrip(".").strip()
            if not text:
                continue
            parts = [text]
            trailing = _TRAILING_PAREN.fullmatch(text)
            if trailing:
                main = trailing.group(1).strip()
                inner = trailing.group(2).strip()
                # Keep "Chloroethane (ethyl chloride)"; skip oxidation "Cobalt(II)".
                if main and inner and not _OXIDATION_STATE.fullmatch(inner):
                    parts.append(main)
                    parts.append(inner)
            for part in parts:
                for piece in re.split(r"[;/]", part):
                    alias = piece.strip().casefold()
                    if alias:
                        out.add(alias)
        return frozenset(out)

    @staticmethod
    def stern_salt_names(name: Optional[str], ref: Optional[str]) -> frozenset[str]:
        """Salt names only (``calcium carbonate``) — never the bare metal heading."""
        if not name:
            return frozenset()
        metal = str(name).strip()
        # Accept "Calcium" or "Decomposition of Al2(SO4)3" (handled via formula).
        if not metal or " " in metal:
            return frozenset()
        ref_key = (ref or "").strip()
        anions: list[str] = []
        if ref_key in _STERN30_REFS or "NSRDS30" in ref_key:
            anions = ["carbonate"]
        elif ref_key in _STERN7_REFS or "NSRDS7" in ref_key:
            anions = ["sulfate", "sulphate"]
        else:
            anions = ["carbonate", "sulfate", "sulphate"]
        return frozenset(f"{metal} {anion}".casefold() for anion in anions)
