"""
Stern NSRDS parser + equilibrium interpolation tests.

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.equilibrium_interpolate import EquilibriumInterpolate
from stern_nsrds.page_selections import default_page_selections, pdf_from_printed
from stern_nsrds.parse_salt_sections import EquilibriumPoint, SaltSectionParser
from stern_nsrds.paths import printed_to_pdf_offset

# Clean CaCO₃ calcite log K table (NSRDS-30 printed values)
_CACO3_CALCITE = """
Calcium

The reaction CaCO3 = CaO + CO2 is reversible.

Decomposition of CaCO3
CaCO3(c) = CaO(c) + CO2(g)

A. Calcite

T CaO CaCO3 Reaction fef fef Afef AG logK K
298.15 -39.7 -92.9 -160.5 130.4 -22.850 1.41 x 10-23
400 -41.5 -96.4 -160.3 114.2 -14.909 1.23 x 10-15
500 -44.9 -103.3 -159.7 98.43 -10.283 5.21 x 10-11
600 -48.7 -111.4 -158.9 82.2 -7.219 6.04 x 10-8
700 -52.7 -119.8 -158.1 67.61 -5.045 9.01 x 10-6
800 -56.6 -128.2 -157.2 52.4 -3.430 3.71 x 10-4
900 -60.3 -136.4 -156.3 37.63 -2.184 6.55 x 10-3
1000 -63.85 -144.2 -155.4 22.90 -1.196 6.36 x 10-2
1100 -67.2 -151.8 -154.5 8.360 -0.397 4.01 x 10-1
1200 -70.5 -159.0 -153.6 -6.063 +0.264 1.84
"""


def test_offsets() -> None:
    assert printed_to_pdf_offset("30") == 8
    assert printed_to_pdf_offset("7") == 10
    assert pdf_from_printed(1, "30") == 9
    assert pdf_from_printed(15, "30") == 23


def test_selections_cover_all_pages() -> None:
    data = default_page_selections("30", pdf_page_count=44)
    pages = {p for s in data["selections"] for p in s["pdfPages"]}
    assert pages == set(range(1, 45))
    assert data["refKey"] == "SternNSRDS30"


def test_parse_caco3_calcite_keeps_table_and_raw() -> None:
    sections = SaltSectionParser.sections_from_page_texts(
        [(23, _CACO3_CALCITE)],
        printed_offset=8,
        source="30",
    )
    assert len(sections) >= 1
    section = sections[0]
    assert section.formula == "CaCO3"
    assert "Calcium" in section.raw_text or "CaCO3" in section.raw_text
    assert len(section.table) >= 8
    temps = [p.T_K for p in section.table]
    assert 800.0 in temps
    assert 900.0 in temps


_COPPER_NSRDS7 = """
Copper
Cu (I). Cu2SO4 oxidizes in air. Cu (II). There is general agreement that the
first product of the decomposition of CuSO4 is an oxysulfate, CuO·CuSO4.
Density of CuSO4
Decomposition of CuSO4
(1) CuSO4(c) = CuO(c) + SO3(g)
C. Equilibrium pressures (atm)
T SO2 O2 SO3 Total
298.15 5.31 x 10-28 2.66 x 10-28 1.85 x 10-29 8.15 x 10-28
900 3.16 x 10-3 1.58 x 10-3 7.89 x 10-4 5.52 x 10-3
"""


def test_copper_section_prefers_cuso4_over_incidental_cu2so4() -> None:
    sections = SaltSectionParser.sections_from_page_texts(
        [(22, _COPPER_NSRDS7)],
        printed_offset=10,
        source="7",
    )
    assert sections
    copper = next(s for s in sections if "Copper" in (s.name or ""))
    assert copper.formula == "CuSO4"
    assert "cuso4" in (copper.salt_id or "")


def test_normalize_surya_latex_sci() -> None:
    norm = SaltSectionParser.normalize_ocr_text(
        r"900 -3.430 3.71 \times 10^{-4}"
    )
    assert "x" in norm.casefold() or "10-4" in norm.replace(" ", "")
    assert "3.71" in norm


def test_surya_t_shift_repair() -> None:
    """Surya sometimes labels the 298.15 K row as 400 K (off-by-100)."""
    raw = """
Calcium
CaCO3 = CaO + CO2
400 -39.7 -92.9 -160.5 130.4 -22.850 1.41 x 10-23
500 -41.5 -96.4 -160.3 114.2 -14.909 1.23 x 10-15
600 -44.9 -103.3 -159.7 98.43 -10.283 5.21 x 10-11
700 -48.7 -111.4 -158.9 82.2 -7.219 6.04 x 10-8
800 -52.7 -119.8 -158.1 67.61 -5.045 9.01 x 10-6
900 -56.6 -128.2 -157.2 52.4 -3.430 3.71 x 10-4
1000 -60.3 -136.4 -156.3 37.63 -2.184 6.55 x 10-3
1100 -63.85 -144.2 -155.4 22.90 -1.196 6.36 x 10-2
1200 -67.2 -151.8 -154.5 8.360 -0.397 4.01 x 10-1
"""
    sections = SaltSectionParser.sections_from_page_texts(
        [(23, raw)],
        printed_offset=8,
        source="30",
    )
    table = sections[0].table
    assert table[0].T_K == 298.15
    assert abs(table[0].logK - (-22.850)) < 1e-6
    # 900 label → 800 after repair; logK -3.430 brackets P*=1e-3 with next point
    temps = {p.T_K for p in table}
    assert 800.0 in temps
    T = EquilibriumInterpolate.temperature_K_at_P(table, P_atm=1e-3)
    assert T is not None and 800.0 < T < 900.0


def test_interpolate_p_star_between_800_and_900() -> None:
    table = [
        EquilibriumPoint(T_K=800.0, logK=-3.430, K=3.71e-4, P_atm=3.71e-4),
        EquilibriumPoint(T_K=900.0, logK=-2.184, K=6.55e-3, P_atm=6.55e-3),
    ]
    T = EquilibriumInterpolate.temperature_K_at_P(table, P_atm=1e-3)
    assert T is not None
    assert 800.0 < T < 900.0


def test_no_extrapolation_outside_table() -> None:
    table = [
        EquilibriumPoint(T_K=800.0, logK=-3.430, K=3.71e-4, P_atm=3.71e-4),
        EquilibriumPoint(T_K=900.0, logK=-2.184, K=6.55e-3, P_atm=6.55e-3),
    ]
    assert EquilibriumInterpolate.temperature_K_at_P(table, P_atm=1e-10) is None
    assert EquilibriumInterpolate.temperature_K_at_P(table, P_atm=10.0) is None
