"""
NSRDS chapter References → one array item per citation.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.chapter_references import ChapterReferences


_SAMPLE = """
References
[1] Rossini, F. D., Selected values, NBS Circ. 500 (U.S. Government Printing Office, Washington, D.C., 20402, 1952).
[2] Kelley, K. K., Bur. Mines Bull. 584 (1960). An advance issue of a revision
of the tables of [1] containing the first 34 elements.
[10a] JANAF Thermochemical Data (1965). (b) First Addendum 1966.
[25a] Colson, J. C., Compt. rend. 259, 3541 (1964).
U.S. GOVERNMENT PRINTING OFFICE : 1966
Announcement of New Publications on Standard Reference Data
"""


def test_one_item_per_reference_skips_inline_cite() -> None:
    refs = ChapterReferences.parse(_SAMPLE)
    assert [r["id"] for r in refs] == ["1", "2", "10a", "25a"]
    assert refs[0]["text"].startswith("Rossini")
    assert "containing the first 34" in refs[1]["text"]
    assert "[1] containing" in refs[1]["text"] or "of [1] containing" in refs[1]["text"]
    assert refs[2]["id"] == "10a"
    assert "First Addendum" in refs[2]["text"]
    assert "GOVERNMENT PRINTING" not in refs[-1]["text"]


def test_attach_only_on_references_kind() -> None:
    other = ChapterReferences.attach({"kind": "narrative", "text": _SAMPLE})
    assert "references" not in other
    chapter = ChapterReferences.attach(
        {"kind": "references", "text": _SAMPLE},
        text=_SAMPLE,
    )
    assert chapter["reference_count"] == 4
    assert len(chapter["references"]) == 4
