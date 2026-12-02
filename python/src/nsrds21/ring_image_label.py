"""Recognise ring / group diagrams stored as Surya ``<img alt="…">`` cells.

Notation in Benson ring-correction drawings (classic ROP monomer set):

- Polygon = ring size (triangle 3, square/rectangle 4, pentagon 5, hexagon 6)
- Plain vertices = CH2
- Circles = heteroatom (O) replacing CH2

Surya ``alt`` text is often a weak geometry paraphrase. For Appendix A-2 oxygen
ring corrections, assign the known ordered seven-monomer series by **image
position**, and keep ``alt`` only as provenance. Other image-led tables need a
separate curated pass (do not invent names from vague alts).

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import re
from typing import Any, Optional


_IMG = re.compile(r"<img\b([^>]*)>", re.I)
_ALT = re.compile(r'\balt\s*=\s*"([^"]*)"', re.I)

# Classic cyclic-ether / formal ROP set used in 1960s–70s ring-strain tables.
# Order = printed order of structure drawings under A-2 ring corrections.
OXYGEN_RING_CORRECTION_SERIES: tuple[dict[str, str], ...] = (
    {
        "position": "1",
        "ring_geometry": "3-membered ring (1 circle)",
        "compound_name": "Ethylene oxide (Oxirane)",
        "chemical_formula": "C2H4O",
    },
    {
        "position": "2",
        "ring_geometry": "4-membered ring (1 circle)",
        "compound_name": "Oxetane (Trimethylene oxide)",
        "chemical_formula": "C3H6O",
    },
    {
        "position": "3",
        "ring_geometry": "5-membered ring (1 circle)",
        "compound_name": "Tetrahydrofuran / THF (Oxolane)",
        "chemical_formula": "C4H8O",
    },
    {
        "position": "4",
        "ring_geometry": "6-membered ring (1 circle)",
        "compound_name": "Tetrahydropyran / THP (Oxane)",
        "chemical_formula": "C5H10O",
    },
    {
        "position": "5",
        "ring_geometry": "6-membered ring (2 circles, 1,3-positions)",
        "compound_name": "1,3-Dioxane",
        "chemical_formula": "C4H8O2",
    },
    {
        "position": "6",
        "ring_geometry": "6-membered ring (2 circles, 1,4-positions)",
        "compound_name": "1,4-Dioxane",
        "chemical_formula": "C4H8O2",
    },
    {
        "position": "7",
        "ring_geometry": "6-membered ring (3 circles, 1,3,5-positions)",
        "compound_name": "1,3,5-Trioxane",
        "chemical_formula": "C3H6O3",
    },
)


# Fingerprint of the printed A-2 oxygen ROP drawings (printed ~42).
# Other ring-correction pages (e.g. unsaturated/lactone drawings on ~43) share
# the same circle/polygon notation but are a different series — do not bind.
_OXYGEN_SERIES_ALT_NEEDLES: tuple[str, ...] = (
    "inverted triangle",
    "portion of a triangle",
    "portion of a rectangle",
    "portion of a pentagon",
    "portion of a hexagon",
    "portion of a hexagon",
    "cluster of three circles",
)


class RingImageLabel:
    """Static helpers: detect image cells; assign curated ring labels."""

    @staticmethod
    def extract_alt(html_fragment: str) -> Optional[str]:
        """Return the first ``alt`` on an ``<img>`` in ``html_fragment``, if any."""
        for img in _IMG.finditer(html_fragment or ""):
            m = _ALT.search(img.group(1))
            if m and m.group(1).strip():
                return m.group(1).strip()
        return None

    @staticmethod
    def cell_has_image(html_fragment: str) -> bool:
        return bool(_IMG.search(html_fragment or ""))

    @staticmethod
    def clean_alt(alt: Optional[str]) -> Optional[str]:
        """Light cleanup of Surya alt (no chemical invention)."""
        if not alt or not alt.strip():
            return None
        text = alt.strip()
        cleaned = re.sub(
            r"^(?:portion\s+of\s+(?:a|an)\s+|cyclic\s+structure:\s*)",
            "",
            text,
            flags=re.I,
        ).strip()
        return cleaned or text

    @staticmethod
    def recognise(alt: Optional[str]) -> Optional[str]:
        """Fallback label = cleaned alt only (series assignment is preferred)."""
        return RingImageLabel.clean_alt(alt)

    @staticmethod
    def label_from_cell_html(html_fragment: str) -> Optional[str]:
        """Placeholder label from alt until series assignment runs."""
        return RingImageLabel.recognise(RingImageLabel.extract_alt(html_fragment))

    @staticmethod
    def looks_like_oxygen_ring_series(image_cells: list[dict[str, Any]]) -> bool:
        """True when alts match the classic seven oxygen ROP drawings."""
        if len(image_cells) < len(_OXYGEN_SERIES_ALT_NEEDLES):
            return False
        for cell, needle in zip(image_cells, _OXYGEN_SERIES_ALT_NEEDLES):
            alt = str(cell.get("alt") or "").casefold()
            if needle not in alt:
                return False
        return True

    @staticmethod
    def apply_oxygen_ring_series(
        image_cells: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """
        Bind A-2 oxygen ring-correction drawings to the classic 7-monomer series.

        Only call when ``looks_like_oxygen_ring_series`` is true. Non-matching
        pages keep cleaned alt and ``needs-curation`` (same notation elsewhere).
        """
        if not RingImageLabel.looks_like_oxygen_ring_series(image_cells):
            out: list[dict[str, Any]] = []
            for cell in image_cells:
                entry = dict(cell)
                entry["recognized"] = RingImageLabel.clean_alt(entry.get("alt"))
                entry["recognition"] = "needs-curation"
                out.append(entry)
            return out

        out = []
        for i, cell in enumerate(image_cells):
            entry = dict(cell)
            if i < len(OXYGEN_RING_CORRECTION_SERIES):
                mono = OXYGEN_RING_CORRECTION_SERIES[i]
                entry["position"] = int(mono["position"])
                entry["ring_geometry"] = mono["ring_geometry"]
                entry["compound_name"] = mono["compound_name"]
                entry["chemical_formula"] = mono["chemical_formula"]
                entry["recognized"] = mono["compound_name"]
                entry["recognition"] = "oxygen-ring-correction-series"
            else:
                entry["recognized"] = RingImageLabel.clean_alt(entry.get("alt"))
                entry["recognition"] = "needs-curation"
            out.append(entry)
        return out
