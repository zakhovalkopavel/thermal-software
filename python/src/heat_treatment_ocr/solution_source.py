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

    _METHODS = "solutions/aseyev/Electrolytes methods for calculation (Aseyev 2001).pdf"
    _PROPERTIES = "solutions/aseyev/Electrolytes properties of solutions (Aseyev 1999).pdf"
    _EQUILIBRIA = "solutions/aseyev/Electrolytes equilibria in solutions (Aseyev 1999).pdf"
    _MATUBAYASI = (
        "solutions/transport-models/Surface tension of aqueous electrolyte solutions "
        "(Matubayasi 2014).pdf"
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
