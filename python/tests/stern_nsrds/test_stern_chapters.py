"""
Stern narrative chapter TOC + equation extraction.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.chapter_toc import chapters_for
from stern_nsrds.parse_chapters import SternChapterParser
from stern_nsrds.stern_chapter_equations import SternChapterEquations


def test_nsrds30_chapter_list() -> None:
    ids = [c.id for c in chapters_for("30")]
    assert ids == [
        "introduction",
        "kinetics-of-thermal-decomposition",
        "suggestions-for-experimental-work",
        "units-symbols-and-abbreviations",
        "references",
    ]


def test_nsrds7_chapter_list_from_contents() -> None:
    ids = [c.id for c in chapters_for("7")]
    assert ids == [
        "introduction",
        "phase-transitions",
        "density",
        "decomposition-equilibria",
        "kinetics-of-thermal-decomposition",
        "units-symbols-and-abbreviations",
        "appendix",
        "references",
    ]
    appendix = next(c for c in chapters_for("7") if c.id == "appendix")
    assert appendix.printed_first == 35
    assert appendix.printed_last == 36
    assert len(appendix.subsections) == 4
    assert appendix.kind == "appendix"


def test_numbered_kinetic_equation_boundaries() -> None:
    text = (
        "For such particles of initial radius, R_0, the fraction decomposed "
        "at time t is\n"
        r"\alpha = 1 - (1 - k_2 t / R_0)^3 \quad (5)"
        "\n"
        "These equations were first derived for spherical particles."
    )
    eqs = SternChapterEquations.extract(text, pdf_page=13, printed_page=5)
    assert eqs
    eq = next(e for e in eqs if e.get("number") == 5)
    assert eq["kind"] in {"numbered_equation", "kinetic_rate_law"}
    assert "α" in eq["expression"] or "alpha" in eq["expression"].casefold()
    assert r"\alpha" in (eq.get("latex") or "")
    assert eq["boundaries"].get("geometry") == "spherical_particle"
    assert eq["boundaries"]["variables"]["alpha"]["range"] == [0, 1]


def test_reaction_formulas_captured() -> None:
    text = r"\text{MCO}_3 = \text{MO} + \text{CO}_2(\text{g})"
    eqs = SternChapterEquations.extract(text, pdf_page=9, printed_page=1)
    assert eqs
    assert "MCO3" in eqs[0]["formulas"] or "CO2" in eqs[0]["formulas"]
    assert eqs[0]["kind"] == "chemical_reaction"
    assert r"\text{MCO}" in (eqs[0].get("latex") or "")


def test_slice_stops_at_next_heading() -> None:
    definition = chapters_for("30")[0]  # introduction
    text = (
        "A. Introduction\n"
        "The carbonate ion is planar.\n"
        "B. Kinetics of Thermal Decomposition\n"
        "Should not appear.\n"
    )
    sliced = SternChapterParser._slice_page(
        text,
        definition=definition,
        is_first=True,
        is_last=True,
    )
    assert "carbonate ion" in sliced
    assert "Should not appear" not in sliced
