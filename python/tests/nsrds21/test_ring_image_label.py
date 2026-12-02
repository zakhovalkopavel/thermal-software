"""
Ring-diagram image cell recognition (Appendix A corrections).

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from nsrds21.chapter_tables import ChapterTables
from nsrds21.ring_image_label import (
    OXYGEN_RING_CORRECTION_SERIES,
    RingImageLabel,
)


_RING_HTML = """
<table>
<tr><td>Strain ether oxygen gauche</td><td>0.3</td></tr>
<tr><td>Di-tertiary ethers</td><td>8.4</td></tr>
<tr><td><img alt="Inverted triangle symbol"/></td>
<td>26.9</td><td>31.4</td><td>-2.0</td><td>-2.8</td><td>-3.0</td><td>-2.6</td><td>-2.3</td><td>-2.3</td></tr>
<tr><td><img alt="Portion of a triangle symbol"/></td><td>6.0</td></tr>
<tr><td><img alt="Portion of a rectangle symbol"/></td><td>1.5</td></tr>
<tr><td><img alt="Portion of a pentagon symbol"/></td><td>4.2</td></tr>
<tr><td><img alt="Portion of a hexagon symbol"/></td><td>4.0</td></tr>
<tr><td><img alt="Portion of a hexagon symbol"/></td><td>3.0</td></tr>
<tr><td><img alt="Portion of a cluster of three circles symbol"/></td><td>1.3</td></tr>
</table>
"""


def test_series_has_seven_rop_monomers() -> None:
    assert len(OXYGEN_RING_CORRECTION_SERIES) == 7
    assert OXYGEN_RING_CORRECTION_SERIES[0]["compound_name"].startswith(
        "Ethylene oxide"
    )
    assert OXYGEN_RING_CORRECTION_SERIES[6]["compound_name"] == "1,3,5-Trioxane"
    assert OXYGEN_RING_CORRECTION_SERIES[4]["chemical_formula"] == "C4H8O2"
    assert OXYGEN_RING_CORRECTION_SERIES[5]["chemical_formula"] == "C4H8O2"


def test_recognise_does_not_invent_from_geometry_alt() -> None:
    """Surya polygon alts are provenance only — not chemical names."""
    cleaned = RingImageLabel.recognise("Inverted triangle symbol")
    assert cleaned == "Inverted triangle symbol"
    assert "ethylene" not in (cleaned or "").casefold()


def test_apply_oxygen_ring_series_by_position() -> None:
    cells = [
        {"row": i, "alt": alt, "source": "ocr-img-alt"}
        for i, alt in enumerate(
            (
                "Inverted triangle symbol",
                "Portion of a triangle symbol",
                "Portion of a rectangle symbol",
                "Portion of a pentagon symbol",
                "Portion of a hexagon symbol",
                "Portion of a hexagon symbol",
                "Portion of a cluster of three circles symbol",
            )
        )
    ]
    assert RingImageLabel.looks_like_oxygen_ring_series(cells)
    bound = RingImageLabel.apply_oxygen_ring_series(cells)
    assert [c["compound_name"] for c in bound] == [
        m["compound_name"] for m in OXYGEN_RING_CORRECTION_SERIES
    ]
    assert bound[4]["ring_geometry"].startswith("6-membered")
    assert "1,3" in bound[4]["ring_geometry"]
    assert "1,4" in bound[5]["ring_geometry"]
    assert bound[6]["chemical_formula"] == "C3H6O3"
    assert all(c["recognition"] == "oxygen-ring-correction-series" for c in bound)


def test_other_ring_page_not_bound_to_oxygen_series() -> None:
    """Printed ~43 unsaturated/lactone drawings share notation but not names."""
    cells = [
        {
            "row": 0,
            "alt": "Cyclic structure: a square with a circle at the top vertex",
            "source": "ocr-img-alt",
        },
        {
            "row": 1,
            "alt": "Pentene structure: a hexagon with a circle at the top vertex",
            "source": "ocr-img-alt",
        },
    ]
    assert not RingImageLabel.looks_like_oxygen_ring_series(cells)
    bound = RingImageLabel.apply_oxygen_ring_series(cells)
    assert all(c["recognition"] == "needs-curation" for c in bound)
    assert "compound_name" not in bound[0]
    assert "ethylene" not in str(bound[0].get("recognized") or "").casefold()


def test_parse_ring_corrections_with_images() -> None:
    parsed = ChapterTables._parse_html_table(
        _RING_HTML,
        caption=(
            "TABLE A-2. Corrections to be Applied to Ring Compound Estimates"
        ),
        printed_page=42,
        ring_corrections=True,
    )
    assert parsed is not None
    assert parsed["label"] == "A-2"
    assert parsed["kind"] == "ring_corrections"
    assert parsed["columns"][0] == "ring"
    assert parsed["columns"][1] == "DeltaHf_298"
    assert parsed["rows"][0][0] == "Strain ether oxygen gauche"
    assert parsed["rows"][0][1] == 0.3
    rings = [r[0] for r in parsed["rows"]]
    assert "Ethylene oxide (Oxirane)" in rings
    assert "Oxetane (Trimethylene oxide)" in rings
    assert "Tetrahydrofuran / THF (Oxolane)" in rings
    assert "Tetrahydropyran / THP (Oxane)" in rings
    assert "1,3-Dioxane" in rings
    assert "1,4-Dioxane" in rings
    assert "1,3,5-Trioxane" in rings
    assert "cyclic peroxide" not in " ".join(str(r) for r in rings).casefold()
    cells = parsed["image_cells"]
    assert len(cells) == 7
    assert cells[0]["alt"] == "Inverted triangle symbol"
    assert cells[0]["compound_name"].startswith("Ethylene oxide")
    assert cells[6]["compound_name"] == "1,3,5-Trioxane"
    assert cells[6]["recognition"] == "oxygen-ring-correction-series"
