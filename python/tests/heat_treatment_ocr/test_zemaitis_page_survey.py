"""Zemaitis page map: formula pages paired with the tables that use them."""

from __future__ import annotations

from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey

_NOMENCLATURE = (
    "d - solution density, equation (2.34) is the definition of the mixture "
    "density used later when the partial molal volume is introduced.\n"
)
_TOC = "TABLE OF CONTENTS\n" + "\n".join(
    f"Pitzer's Method {'.' * 12} {70 + i}" for i in range(10)
)
_PITZER = """
                                                      PITZER'S METHOD

In expanding the Debye-Huckel method, terms were added for short-range forces.
The osmotic pressure equation is

               ln gamma = f + m B                                          ( 4 .6 3 )

71
"""
_APPENDIX = """
                                      APPENDIX 4 . 4
                                PITZER PARAMETERS

Table 1: Inorganic Acids. Bases and Salts of 1-1 Type

species             beta0       beta1        Cphi     Max m
NaCl                0.0765      0.2664       0.00127  6
KCl                 0.04835     0.2122      -0.00084  4.8
NaOH                0.0864      0.253        0.0044   6
180
"""
_CONTINUATION = """
Table 6: Inorganic Compounds of 2-1 Type

CaCl2                         0.4212              2.152   -0.00064
MgCl2                         0.4698              2.242    0.00979
Ca(NO3)2                      0.2811              1.879   -0.03798
184
"""


def test_spaced_equation_number_is_a_definition() -> None:
    feat = ZemaitisPageSurvey.features(_PITZER)
    assert feat["equationNumbers"] == ("4.63",)
    assert feat["role"] == "formula"
    assert feat["headingMethod"] == "Pitzer"
    assert feat["printedPage"] == 71


def test_nomenclature_density_word_is_not_a_heading() -> None:
    feat = ZemaitisPageSurvey.features(_NOMENCLATURE)
    assert feat["headingMethod"] is None
    assert feat["role"] == "other"


def test_toc_does_not_steal_the_pitzer_section() -> None:
    report = ZemaitisPageSurvey.survey_texts(
        [_NOMENCLATURE, _TOC, _PITZER, _APPENDIX, _CONTINUATION]
    )
    assert report["dataset"] is False
    assert report["roleCounts"]["contents"] == 1
    assert report["roleCounts"]["formula"] == 1
    assert report["roleCounts"]["data"] == 2
    assert len(report["pairs"]) == 1
    pair = report["pairs"][0]
    assert pair["method"] == "Pitzer"
    assert pair["appendix"] == "4.4"
    assert pair["formulaPdfPages"] == [3]
    assert pair["equations"] == ["4.63"]
    assert pair["dataPdfPages"] == [4, 5]
    assert pair["dataPrintedPages"] == [180, 184]
    assert report["ocrPages"] == [3, 4, 5]
    assert "Table 1: Inorganic Acids" in pair["tableCaptions"][0]


def test_later_chapter_is_not_pulled_into_the_pitzer_tables() -> None:
    nomenclature = (
        "aW - water activity                                          (2.21)\n\n"
        "Symbols used in the following chapters of the handbook.\n"
    )
    later = """
PITZER'S METHOD

ln gamma = f + m B                                          (7.18)

400
"""
    report = ZemaitisPageSurvey.survey_texts(
        [nomenclature, _PITZER, _APPENDIX, _CONTINUATION, later]
    )
    pair = report["pairs"][0]
    assert pair["formulaPdfPages"] == [2]
    assert pair["equations"] == ["4.63"]
    assert 5 not in pair["formulaPdfPages"]
    assert ZemaitisPageSurvey.features(nomenclature)["role"] == "other"


def test_appendix_citation_is_not_a_title() -> None:
    citation = (
        "The mixed-electrolyte coefficients are tabulated in\n"
        "Appendix 5.1.\n"
        "The calculation then continues with the same Pitzer equations.\n"
    )
    assert ZemaitisPageSurvey.features(citation)["appendixOnPage"] is None
    title = (
        "APPENDIX 4 . 4\n"
        "PITZER PARAMETERS\n"
        "From: K.S. Pitzer\n"
        "Table 1: Inorganic Acids\n"
        "NaCl 0.0765 0.2664 0.00127\n"
    )
    assert ZemaitisPageSurvey.features(title)["appendixOnPage"] == "4.4"


def test_markdown_names_the_pair(tmp_path) -> None:
    report = ZemaitisPageSurvey.survey_texts([_PITZER, _APPENDIX])
    text = ZemaitisPageSurvey.to_markdown(report)
    assert "pdftotext orientation only" in text
    assert "Pitzer" in text
    assert "4.4" in text
    paths = ZemaitisPageSurvey.write_report(report, tmp_path)
    assert paths["json"].is_file()
    assert "4.63" in paths["markdown"].read_text(encoding="utf-8")
