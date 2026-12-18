"""
heat_treatment_ocr.solution_source — one handbook in the solution OCR map.

Interparticle is omitted on purpose. Its coefficient tables are the Methods copy.

Refs:
  [102] AseyevProperties1999
  [103] AseyevEquilibria1999
  [104] AseyevMethods2001
  [105] Matubayasi2014
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SolutionSource:
    """PDF, Tesseract draft folder, and the literature key for one book."""

    source_id: str
    draft_id: str
    pdf_rel: str
    ref: str


class SolutionSources:
    """The four books the page map opens. Interparticle is not one of them."""

    _METHODS = "quenching/solutions/aseev/Electrolytes - methods for calculation of the (Aseev).pdf"
    _PROPERTIES = "quenching/solutions/aseev/Electrolytes properties of solutions - methods for (Aseev).pdf"
    _EQUILIBRIA = "quenching/solutions/aseev/Electrolytes equilibria in solutions and phase equilibria (Aseev).pdf"
    _MATUBAYASI = (
        "quenching/solutions/Surface Tension and Related Thermodynamic Quantities "
        "of (Matubayasi Norihiro).pdf"
    )

    @staticmethod
    def scanned() -> tuple[SolutionSource, ...]:
        """Books that contribute at least one Surya page."""
        return (
            SolutionSource("aseyev-methods", "aseev-methods", SolutionSources._METHODS, "AseyevMethods2001"),
            SolutionSource(
                "aseyev-properties",
                "aseev-properties",
                SolutionSources._PROPERTIES,
                "AseyevProperties1999",
            ),
            SolutionSource(
                "aseyev-equilibria",
                "aseev-equilibria",
                SolutionSources._EQUILIBRIA,
                "AseyevEquilibria1999",
            ),
            SolutionSource(
                "matubayasi-2013",
                "matubayasi",
                SolutionSources._MATUBAYASI,
                "Matubayasi2014",
            ),
        )

    @staticmethod
    def by_id(source_id: str) -> SolutionSource:
        for source in SolutionSources.scanned():
            if source.source_id == source_id:
                return source
        raise KeyError(source_id)
