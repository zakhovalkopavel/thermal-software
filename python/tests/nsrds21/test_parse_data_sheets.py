"""
NSRDS-21 data-sheet parser tests (fixture text mirrors a chloroethane sheet).

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from nsrds21.page_selections import PRINTED_TO_PDF_OFFSET, default_page_selections, pdf_from_printed
from nsrds21.parse_data_sheets import DataSheetParser

_CHLOROETHANE = """
Reaction: Chloroethane (ethyl chloride)

C2H5Cl (I) → C2H4 (II) + HCl (III)

                               I                II          III
AH(g)                          -26.3              12.5        -22.1
S°(298)                          66.0            52.5         44.6
Cp(298)                           15.1             10.4             7.0

AS°=31.1 g/mole
A H°= 16.7 kcal/mole
A Cp= 2.3 g/mole

  log A           E      log k T            Conditions            System
    13.16        56.46    -4.46           740-940 °K             S.P. shock [1] W. Tsang
    14.2         59.5     -4.37           671-766 °K            static [2] Barton

Preferred:
    log k= 13.2 — 56.5/0.
    log A est   = 13.3 (see section II — 1.0).

Experimental

    [1]   Analysis is G.L.C. on ethylene.
"""


def test_pdf_offset() -> None:
    assert pdf_from_printed(1) == 1 + PRINTED_TO_PDF_OFFSET
    assert pdf_from_printed(65) == 85


def test_selections_cover_all_pdf_pages() -> None:
    data = default_page_selections(pdf_page_count=660)
    pages = {p for s in data["selections"] for p in s["pdfPages"]}
    assert pages == set(range(1, 661))
    assert data["scope"] == "full-monograph"


def test_parse_chloroethane_sheet_keeps_full_fields() -> None:
    sheets = DataSheetParser.sheets_from_page_texts(
        [(85, _CHLOROETHANE)],
        printed_offset=PRINTED_TO_PDF_OFFSET,
    )
    assert len(sheets) == 1
    sheet = sheets[0]
    assert "chloroethane" in sheet.reaction_id
    assert sheet.title.startswith("Chloroethane")
    assert sheet.pdf_pages == [85]
    assert sheet.printed_pages == [65]
    assert sheet.preferred_log10_A_s == 13.2 or sheet.preferred_log10_A_s == 13.3
    assert sheet.preferred_E_kcal_mol == 56.5
    assert sheet.delta_H_kcal_mol == 16.7
    assert sheet.species_thermo_text is not None
    assert "-26.3" in sheet.species_thermo_text
    assert len(sheet.experimental_rows) >= 2
    assert sheet.experimental_notes is not None
    assert "G.L.C." in sheet.experimental_notes
    assert any(c.index == 1 for c in sheet.literature_citations)
    assert sheet.raw_text.startswith("Reaction:")


_CHLOROETHANE_SURYA = r"""
Reaction: Chloroethane (ethyl chloride)
\text{C}_2\text{H}_5\text{Cl (I)} \rightarrow \text{C}_2\text{H}_4 \text{ (II)} + \text{HCl (III)}
\Delta S^\circ = 31.1 \text{ g/mole}
\Delta H^\circ = 16.7 \text{ kcal/mole}
\Delta C_p^\circ = 2.3 \text{ g/mole}
Preferred:
\log k = 13.2 - 56.5/\theta
\log A_{\text{est}} = 13.3 (see section II-1.0).
Experimental
[1] Analysis is G.L.C. on ethylene.
13.16 56.46 -4.46 740-940 °K S.P. shock [1] W. Tsang
14.2 59.5 -4.37 671-766 °K static [2] Barton
"""


def test_parse_surya_latex_style_sheet() -> None:
    sheets = DataSheetParser.sheets_from_page_texts(
        [(85, _CHLOROETHANE_SURYA)],
        printed_offset=PRINTED_TO_PDF_OFFSET,
    )
    sheet = sheets[0]
    assert sheet.delta_S == 31.1
    assert sheet.delta_H_kcal_mol == 16.7
    assert sheet.delta_Cp == 2.3
    assert sheet.preferred_log10_A_s == 13.2
    assert sheet.preferred_E_kcal_mol == 56.5
    assert len(sheet.experimental_rows) >= 2
    assert sheet.raw_text  # full OCR retained for unparsed fields

