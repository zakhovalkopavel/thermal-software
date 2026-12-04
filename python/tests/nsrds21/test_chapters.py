"""
NSRDS-21 chapter TOC / equation / builder shape tests.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import json
from pathlib import Path

from nsrds21.chapter_equations import ChapterEquations
from nsrds21.chapter_toc import chapters, pdf_span
from nsrds21.build_dataset import Nsrds21DatasetBuilder
from nsrds21.page_selections import PRINTED_TO_PDF_OFFSET, default_page_selections
from nsrds21.parse_data_sheets import DataSheetParser


_ASSUMPTIONS_EQ = r"""
3.0. Assumptions
a. Gases are ideal.
b. The Arrhenius equation is a sufficiently accurate description of a rate constant
k = Ae^{-E/RT} \text{ sec}^{-1} \quad \text{I-3.0-1}
\log k = \log A - E/\theta \quad \text{I-3.0-2}
with \theta = 2.303 RT in units of kcal/mole.
c. Forward and reverse rate constants of a reaction are related through the equilibrium constant by the equation,
K = k_f/k_r \quad \text{I-3.0-3}
"""


def test_chapter_toc_spans_cover_theory_through_references() -> None:
    defs = chapters()
    ids = [c.id for c in defs]
    assert ids[0] == "introduction"
    assert ids[-1] == "references"
    assert "data-sheets" not in ids
    intro = defs[0]
    assert intro.printed_first == 1
    assert intro.printed_last == 9
    pdf_first, pdf_last = pdf_span(intro)
    assert pdf_first == 1 + PRINTED_TO_PDF_OFFSET
    assert pdf_last == 9 + PRINTED_TO_PDF_OFFSET
    refs = defs[-1]
    assert refs.printed_first == 61
    assert refs.printed_last == 62


def test_selections_match_contents_and_cover_all_pdf_pages() -> None:
    data = default_page_selections(pdf_page_count=660)
    pages = {p for s in data["selections"] for p in s["pdfPages"]}
    assert pages == set(range(1, 661))
    ids = [s["id"] for s in data["selections"]]
    assert "introduction" in ids
    assert "appendix-a-group-additivity" in ids
    assert "data-sheets" in ids
    assert "introduction-methods" not in ids


def test_chapter_equations_extract_numbered_arrhenius() -> None:
    eqs = ChapterEquations.extract(_ASSUMPTIONS_EQ, printed_page=2)
    numbers = {e.get("number") for e in eqs}
    assert "I-3.0-1" in numbers or any(
        "Ae" in (e.get("expression") or "") or "A e" in (e.get("expression") or "")
        for e in eqs
    )
    assert any(e.get("printed_page") == 2 for e in eqs)
    assert all("pdf_page" not in e for e in eqs)
    assert any(
        e.get("kind") in {"rate_constant", "numbered_equation", "relation"}
        for e in eqs
    )
    # latex + expression both present on extracted eqs
    for e in eqs:
        assert e.get("latex")
        assert e.get("expression")


def test_reaction_to_dict_omits_pdf_pages() -> None:
    sheets = DataSheetParser.sheets_from_page_texts(
        [
            (
                85,
                "Reaction: Chloroethane\nPreferred:\nlog k = 13.2 — 56.5/0.\n",
            )
        ],
        printed_offset=PRINTED_TO_PDF_OFFSET,
    )
    payload = sheets[0].to_dict()
    assert "pdf_pages" not in payload
    assert payload["printed_pages"] == [65]
    # internal field retained on the dataclass
    assert sheets[0].pdf_pages == [85]


def test_builder_writes_chapters_not_pages(tmp_path: Path) -> None:
    ocr_dir = tmp_path / "ocr"
    ocr_dir.mkdir()
    # Minimal intro page (PDF 21 = printed 1) + one reaction page
    (ocr_dir / "page-0021.txt").write_text(
        "I. Introduction\n1.0. Purpose and Objectives\nThis collection…\n"
        "k = Ae^{-E/RT} \\quad I-3.0-1\n",
        encoding="utf-8",
    )
    (ocr_dir / "page-0085.txt").write_text(
        "Reaction: Chloroethane (ethyl chloride)\n"
        "Preferred:\nlog k = 13.2 — 56.5/0.\n",
        encoding="utf-8",
    )
    processed = tmp_path / "processed"
    report = Nsrds21DatasetBuilder(
        ocr_dir=ocr_dir, processed_dir=processed
    ).build()
    dataset = processed / "dataset"
    assert not (dataset / "pages").exists()
    assert (dataset / "chapters").is_dir()
    assert (dataset / "chapters.json").is_file()
    assert (dataset / "reactions").is_dir()
    assert report.chapters >= 1
    assert report.sheets == 1
    manifest = json.loads((dataset / "manifest.json").read_text(encoding="utf-8"))
    assert "pages" not in manifest
    assert manifest["chapters"] == report.chapters
    reaction_files = list((dataset / "reactions").glob("*.json"))
    assert len(reaction_files) == 1
    reaction = json.loads(reaction_files[0].read_text(encoding="utf-8"))
    assert "pdf_pages" not in reaction
    assert reaction["printed_pages"] == [65]
    arrhenius = json.loads(
        (processed / "nsrds21-arrhenius.json").read_text(encoding="utf-8")
    )
    assert arrhenius["entries"]
    assert "pdfPages" not in arrhenius["entries"][0]
    assert arrhenius["entries"][0]["page"] == 65
