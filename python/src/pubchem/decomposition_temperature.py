"""
pubchem.decomposition_temperature — Parse thermal decomposition temperatures from PubChem texts.

Uses the same temperature units as ``compound_data.pubchem_properties`` (°C / °F / K → kelvin).
Primary source is the Experimental Properties "Decomposition" heading; Melting / Boiling strings
that mention decomposition are a secondary source when they carry a temperature.

Refs: PubChem PUG View Experimental Properties (Decomposition heading).
"""
from __future__ import annotations

import re
from typing import Callable, Optional

from pubchem.experimental_value import ExperimentalQuantity
from pubchem.parsers.experimental_properties import parse_quantities
from pubchem.pubchem_record import PubchemRecord
from pubchem.pubchem_record_summary import experimental_values
from pubchem.pubchem_view import PubchemView

_TEMPERATURE: dict[str, Callable[[float], float]] = {
    "°c": lambda n: n + 273.15,
    "ºc": lambda n: n + 273.15,
    "degreescelsius": lambda n: n + 273.15,
    "°f": lambda n: (n - 32.0) * 5.0 / 9.0 + 273.15,
    "ºf": lambda n: (n - 32.0) * 5.0 / 9.0 + 273.15,
    "k": lambda n: n,
}

_DECOMP = re.compile(r"decomp", re.I)
_HEADING_DECOMPOSITION = "Decomposition"
_HEADING_SECONDARY: tuple[str, ...] = ("Melting Point", "Boiling Point")


class DecompositionTemperature:
    """Extract kelvin decomposition temperatures from a PubChem experimental record."""

    @staticmethod
    def to_kelvin(quantity: ExperimentalQuantity) -> Optional[float]:
        """Convert one parsed temperature quantity to kelvin, or None when the unit is not a temperature."""
        unit = "".join(quantity.unit.strip().lower().split())
        convert = _TEMPERATURE.get(unit)
        if convert is None:
            return None
        return round(convert(quantity.number), 2)

    @staticmethod
    def from_texts(texts: list[str]) -> list[float]:
        """Distinct kelvin values found in printed experimental strings, in first-seen order."""
        found: list[float] = []
        seen: set[float] = set()
        for text in texts:
            for quantity in parse_quantities(text):
                kelvin = DecompositionTemperature.to_kelvin(quantity)
                if kelvin is None or kelvin in seen:
                    continue
                seen.add(kelvin)
                found.append(kelvin)
        return found

    @staticmethod
    def from_record(record: PubchemRecord) -> tuple[Optional[float], list[float], list[str]]:
        """
        Primary Td [K], all Td candidates [K], and the source strings used.

        Prefers the Decomposition heading; adds Melting/Boiling strings that mention decomposition
        when they yield temperatures.
        """
        texts = experimental_values(record, _HEADING_DECOMPOSITION)
        for heading in _HEADING_SECONDARY:
            for text in experimental_values(record, heading):
                if _DECOMP.search(text):
                    texts.append(text)
        # Preserve order, drop exact duplicates.
        texts = list(dict.fromkeys(texts))
        temperatures = DecompositionTemperature.from_texts(texts)
        primary = temperatures[0] if temperatures else None
        return primary, temperatures, texts

    @staticmethod
    def from_view(view: PubchemView) -> tuple[Optional[float], list[float], list[str]]:
        """Same as ``from_record`` but for one experimental view body."""
        texts: list[str] = []
        if view.values:
            for prop in view.values:
                if prop.heading == _HEADING_DECOMPOSITION:
                    texts.extend(c.text for c in prop.citation)
                elif prop.heading in _HEADING_SECONDARY:
                    texts.extend(c.text for c in prop.citation if _DECOMP.search(c.text))
        else:
            from pubchem.pubchem_view_text import view_strings
            texts.extend(view_strings(view, _HEADING_DECOMPOSITION))
            for heading in _HEADING_SECONDARY:
                texts.extend(t for t in view_strings(view, heading) if _DECOMP.search(t))
        texts = list(dict.fromkeys(texts))
        temperatures = DecompositionTemperature.from_texts(texts)
        primary = temperatures[0] if temperatures else None
        return primary, temperatures, texts
