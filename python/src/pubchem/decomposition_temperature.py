"""
pubchem.decomposition_temperature — Parse thermal decomposition temperatures from PubChem texts.

Uses the same temperature units as ``compound_data.pubchem_properties`` (°C / °F / K → kelvin).
Primary source is the Experimental Properties "Decomposition" heading; Melting / Boiling strings
that mention decomposition are a secondary source when they carry a temperature.

Temperatures count only when tied to an explicit decomposition cue:
- forward: "Decomposition temp = 135 °C", "Decomposes at/above/@ 210 °C"
- reverse: "825 °C (decomposes)", "At about 825 °C it decomposes"

Incidental ambient values ("@ 25 °C" next to heat of formation, hydrolysis DT50) are ignored.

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

# Forward cue then temperature (urea "Decomposition temp = 135 °C").
_EXPLICIT_TD = re.compile(
    r"(?:"
    r"decomposition\s*temp(?:erature)?s?"
    r"|decomposition"
    r"|decompos(?:e|es|ed|ing)"
    r"|decomp\.?"
    r")\s*"
    r"(?:"
    r"(?:/\w+)?\s*"  # Decomposes/polymerizes above …
    r"(?:when\s+heated\s+)?"
    r"(?:"
    r"temp(?:erature)?s?\s*[=:]"
    r"|[=:]"
    # `@` / `>` are non-word chars — do not require \b after them.
    r"|(?:at|above|below|over|on)\b"
    r"|[@>≥]"
    r")"
    r")",
    re.I,
)
_EXPLICIT_WINDOW_CHARS = 80

# Temperature then a short bridge into a decomposition marker.
_UNIT = (
    r"°\s*[CF]|º\s*[CF]|deg(?:rees?)?\s*[CF]|K"
)
_NUMBER = r"-?\d+(?:\.\d+)?"
_TEMP_THEN_DECOMP = re.compile(
    rf"(?<![\w.])((?:{_NUMBER}\s*[-–—]\s*)?{_NUMBER})\s*({_UNIT})\b"
    r"(?:\s*(?:at\s+[^,;()]{1,24})?)?"
    r"(?:\s+it)?"
    r"\s*"
    r"(?:"
    r"\(decomp(?:oses|osition|osing)?\.?[^)]{0,40}\)"
    r"|\(decomposes?\)"
    r"|it\s+decomposes\b"
    r"|decomposes\b"
    r"|decomp(?:osition|osing)?\b"
    r")",
    re.I,
)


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
        """Distinct kelvin Td values from explicit decomposition phrases, in first-seen order."""
        found: list[float] = []
        seen: set[float] = set()

        def add(kelvin: Optional[float]) -> None:
            if kelvin is None or kelvin in seen:
                return
            seen.add(kelvin)
            found.append(kelvin)

        for text in texts:
            for match in _EXPLICIT_TD.finditer(text):
                window = text[match.end() : match.end() + _EXPLICIT_WINDOW_CHARS]
                for quantity in parse_quantities(window):
                    add(DecompositionTemperature.to_kelvin(quantity))
            for match in _TEMP_THEN_DECOMP.finditer(text):
                raw = match.group(1)
                unit = match.group(2)
                # Ranges: take both ends when "200-260 °C decomposes"-style appears.
                if re.search(r"[-–—]", raw):
                    left, right = re.split(r"\s*[-–—]\s*", raw, maxsplit=1)
                    add(DecompositionTemperature.to_kelvin(
                        ExperimentalQuantity(float(left.replace(",", "")), unit),
                    ))
                    add(DecompositionTemperature.to_kelvin(
                        ExperimentalQuantity(float(right.replace(",", "")), unit),
                    ))
                else:
                    add(DecompositionTemperature.to_kelvin(
                        ExperimentalQuantity(float(raw.replace(",", "")), unit),
                    ))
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
