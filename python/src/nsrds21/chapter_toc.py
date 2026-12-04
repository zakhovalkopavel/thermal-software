"""Table-of-contents chapter spans for NSRDS-NBS 21 narrative chapters.

Reaction data sheets stay under ``dataset/reactions/``. These spans cover the
front narrative chapters, appendices, and references listed in the Contents
(printed pp. 1–62). Data sheets begin at printed p. 63.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

from nsrds21.page_selections import PDF_PAGE_COUNT, PRINTED_TO_PDF_OFFSET


@dataclass(frozen=True)
class ChapterSubsection:
    """One TOC subsection under a narrative chapter."""

    title: str
    printed_page: Optional[int] = None
    label: Optional[str] = None


@dataclass(frozen=True)
class ChapterDef:
    """One narrative / end-matter chapter from the printed Contents."""

    id: str
    title: str
    toc_label: str
    printed_first: int
    printed_last: int
    heading_patterns: tuple[str, ...]
    end_heading_patterns: tuple[str, ...] = ()
    subsections: tuple[ChapterSubsection, ...] = field(default_factory=tuple)
    kind: str = "narrative"


def chapters() -> list[ChapterDef]:
    """Return TOC chapter definitions for NSRDS-21."""
    return list(_CHAPTERS)


def pdf_span(chapter: ChapterDef) -> tuple[int, int]:
    """Inclusive PDF page span covering ``chapter``."""
    first = chapter.printed_first + PRINTED_TO_PDF_OFFSET
    last = chapter.printed_last + PRINTED_TO_PDF_OFFSET
    return max(1, first), min(PDF_PAGE_COUNT, last)


_CHAPTERS: tuple[ChapterDef, ...] = (
    ChapterDef(
        id="introduction",
        title="Introduction",
        toc_label="I. Introduction",
        printed_first=1,
        printed_last=9,
        heading_patterns=(
            r"^I\.\s*Introduction\b",
            r"^1\.0\.\s*Purpose and [Oo]bjectives\b",
        ),
        end_heading_patterns=(
            r"^II\.\s*Complex [Ff]issions",
        ),
        subsections=(
            ChapterSubsection("Purpose and objectives", 1, "1.0"),
            ChapterSubsection("Scope and limitations", 1, "2.0"),
            ChapterSubsection("Assumptions", 2, "3.0"),
            ChapterSubsection(
                "Thermodynamic relations of a unimolecular first-order reaction",
                2,
                "4.0",
            ),
            ChapterSubsection("Thermochemical data sources", 4, "5.0"),
            ChapterSubsection("General index", 4, "6.0"),
            ChapterSubsection("Reaction sheet information", 4, "7.0"),
            ChapterSubsection("Glossary", 6, "8.0"),
            ChapterSubsection("Experimental errors", 8, "9.0"),
        ),
    ),
    ChapterDef(
        id="complex-fissions-molecular-elimination",
        title="Complex fissions — molecular elimination reactions",
        toc_label="II. Complex Fissions-Molecular Elimination Reactions",
        printed_first=10,
        printed_last=13,
        heading_patterns=(
            r"^II\.\s*Complex [Ff]issions",
            r"^1\. Complex Fissions",
        ),
        end_heading_patterns=(
            r"^III\.\s*Cyclic [Cc]ompound [Rr]eactions\b",
        ),
        subsections=(
            ChapterSubsection("Four-center reactions", 10, "1.0"),
            ChapterSubsection("Three-center elimination reactions", 12, "2.0"),
            ChapterSubsection("Five-center elimination reactions", 12, "3.0"),
            ChapterSubsection("Six-center elimination reactions", 12, "4.0"),
        ),
    ),
    ChapterDef(
        id="cyclic-compound-reactions",
        title="Cyclic compound reactions",
        toc_label="III. Cyclic Compound Reactions",
        printed_first=14,
        printed_last=19,
        heading_patterns=(r"^III\.\s*Cyclic [Cc]ompound [Rr]eactions\b",),
        end_heading_patterns=(
            r"^IV\.\s*Isomerization [Rr]eactions",
        ),
        subsections=(
            ChapterSubsection("Characteristics", 14, "1.0"),
            ChapterSubsection("The biradical mechanism", 14, "2.0"),
            ChapterSubsection(
                "General remarks concerning transition state calculations",
                15,
                "3.0",
            ),
            ChapterSubsection(
                "Transition state estimates for cyclopropanes", 15, "4.0"
            ),
            ChapterSubsection(
                "Transition state estimates for cyclobutanes", 18, "5.0"
            ),
            ChapterSubsection("Polycyclic compounds", 19, "6.0"),
        ),
    ),
    ChapterDef(
        id="isomerization-reactions",
        title="Isomerization reactions (other than cyclic compound reactions)",
        toc_label="IV. Isomerization Reactions (Other Than Cyclic Compound Reactions)",
        printed_first=20,
        printed_last=22,
        heading_patterns=(r"^IV\.\s*Isomerization [Rr]eactions",),
        end_heading_patterns=(
            r"^V\.\s*Simple [Bb]ond [Ff]ission [Rr]eactions\b",
        ),
        subsections=(
            ChapterSubsection("Cope rearrangements", 20, "1.0"),
            ChapterSubsection('"Ene" isomerizations', 21, "2.0"),
            ChapterSubsection("Cis-trans isomerizations", 21, "3.0"),
        ),
    ),
    ChapterDef(
        id="simple-bond-fission-reactions",
        title="Simple bond fission reactions",
        toc_label="V. Simple Bond Fission Reactions",
        printed_first=23,
        printed_last=36,
        heading_patterns=(r"^V\.\s*Simple [Bb]ond [Ff]ission [Rr]eactions\b",),
        end_heading_patterns=(r"^VI\.\s*Free [Rr]adical [Rr]eactions\b",),
        subsections=(
            ChapterSubsection("Characteristics", 23, "1.0"),
            ChapterSubsection("Reliability of the experimental data", 24, "2.0"),
            ChapterSubsection(
                "Kinetic and thermodynamic complications in radical-radical "
                "recombination reactions",
                25,
                "3.0",
            ),
            ChapterSubsection("Method of analysis", 26, "4.0"),
            ChapterSubsection(
                "High and low A-factors in bond fission reactions", 28, "5.0"
            ),
            ChapterSubsection(
                "Rotational barriers in radicals and single shock tube "
                "kinetic results",
                29,
                "6.0",
            ),
            ChapterSubsection(
                "Problems in the kinetics of azo compound decompositions",
                31,
                "7.0",
            ),
            ChapterSubsection(
                "Problems in the amine and hydrazine decompositions", 34, "8.0"
            ),
            ChapterSubsection(
                "Summary of the calculated A-factors for radical-radical "
                "recombination reactions",
                36,
                "9.0",
            ),
        ),
    ),
    ChapterDef(
        id="free-radical-reactions",
        title="Free radical reactions",
        toc_label="VI. Free Radical Reactions",
        printed_first=37,
        printed_last=39,
        heading_patterns=(r"^VI\.\s*Free [Rr]adical [Rr]eactions\b",),
        end_heading_patterns=(
            r"^Appendix\s*A\b",
            r"^APPENDIX\s*A\b",
        ),
        subsections=(
            ChapterSubsection(
                "Characteristics and reliability of the experimental data",
                37,
                "1.0",
            ),
            ChapterSubsection(
                "Transition state estimates of the A-factors in radical "
                "decompositions",
                39,
                "2.0",
            ),
        ),
    ),
    ChapterDef(
        id="appendix-a-group-additivity",
        title="Thermodynamic group additivities",
        toc_label="Appendix A. Thermodynamic Group Additivities",
        printed_first=40,
        printed_last=50,
        heading_patterns=(
            r"^Appendix\s*A\b",
            r"^APPENDIX\s*A\b",
        ),
        end_heading_patterns=(
            r"^Appendix\s*B\b",
            r"^APPENDIX\s*B\b",
        ),
        kind="appendix",
        subsections=(
            ChapterSubsection("Hydrocarbons", 40, "A-1"),
            ChapterSubsection("Oxygen-containing compounds", 41, "A-2"),
            ChapterSubsection("Nitrogen-containing compounds", 44, "A-3"),
            ChapterSubsection("Halogen-containing compounds", 46, "A-4"),
            ChapterSubsection("Free radicals", 48, "A-5"),
        ),
    ),
    ChapterDef(
        id="appendix-b-frequencies",
        title="Frequencies used in transition state calculations",
        toc_label="Appendix B. Frequencies Used in Transition State Calculations",
        printed_first=51,
        printed_last=52,
        heading_patterns=(
            r"^Appendix\s*B\b",
            r"^APPENDIX\s*B\b",
        ),
        end_heading_patterns=(
            r"^Appendix\s*C\b",
            r"^APPENDIX\s*C\b",
        ),
        kind="appendix",
    ),
    ChapterDef(
        id="appendix-c-internal-rotations",
        title="Internal rotations",
        toc_label="Appendix C. Internal Rotations",
        printed_first=53,
        printed_last=54,
        heading_patterns=(
            r"^Appendix\s*C\b",
            r"^APPENDIX\s*C\b",
        ),
        end_heading_patterns=(
            r"^Appendix\s*D\b",
            r"^APPENDIX\s*D\b",
        ),
        kind="appendix",
    ),
    ChapterDef(
        id="appendix-d-free-radicals",
        title="Thermodynamic properties of free radicals",
        toc_label="Appendix D. Thermodynamic Properties of Free Radicals",
        printed_first=55,
        printed_last=60,
        heading_patterns=(
            r"^Appendix\s*D\b",
            r"^APPENDIX\s*D\b",
        ),
        end_heading_patterns=(
            r"^REFERENCES,?\s*to\s*Sections",
            r"^References,?\s*to\s*Sections",
            r"^REFERENCES\b",
        ),
        kind="appendix",
    ),
    ChapterDef(
        id="references",
        title="References",
        toc_label="References, to Sections I-VI and Appendices",
        printed_first=61,
        printed_last=62,
        heading_patterns=(
            r"^REFERENCES,?\s*to\s*Sections",
            r"^References,?\s*to\s*Sections",
            r"^REFERENCES\b",
        ),
        end_heading_patterns=(
            r"^DATA\s*SHEETS\b",
            r"^Data\s*[Ss]heets\b",
        ),
        kind="references",
    ),
)
