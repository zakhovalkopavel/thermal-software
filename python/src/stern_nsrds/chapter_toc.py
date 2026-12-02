"""Table-of-contents chapter spans for Stern NSRDS-7 / 30 narrative chapters.

Element salt sections stay under ``dataset/salts/``. These spans cover the
front narrative chapters (and NSRDS-7 end-matter summary tables) listed in
each monograph's Contents.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

from stern_nsrds.paths import default_pdf_page_count, normalize_source, printed_to_pdf_offset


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


def chapters_for(source: str) -> list[ChapterDef]:
    """Return TOC chapter definitions for NSRDS-7 or NSRDS-30."""
    src = normalize_source(source)
    if src == "30":
        return list(_CHAPTERS_30)
    return list(_CHAPTERS_7)


def pdf_span(chapter: ChapterDef, source: str) -> tuple[int, int]:
    """Inclusive PDF page span covering ``chapter``."""
    offset = printed_to_pdf_offset(source)
    first = chapter.printed_first + offset
    last = chapter.printed_last + offset
    max_pdf = default_pdf_page_count(source)
    return max(1, first), min(max_pdf, last)


_CHAPTERS_30: tuple[ChapterDef, ...] = (
    ChapterDef(
        id="introduction",
        title="Introduction",
        toc_label="A. Introduction",
        printed_first=1,
        printed_last=4,
        heading_patterns=(
            r"^A\.\s*Introduction\b",
            r"^The Carbonates\b",
        ),
        end_heading_patterns=(
            r"^B\.\s*Kinetics of [Tt]hermal [Dd]ecomposition\b",
        ),
        subsections=(
            ChapterSubsection("The structure of the CO3 ion", 1, "1"),
            ChapterSubsection(
                "General features of carbonate decomposition", 1, "2"
            ),
            ChapterSubsection("Phase transitions", 2, "3"),
            ChapterSubsection("Density", 2, "4"),
            ChapterSubsection("Decomposition equilibria", 2, "5"),
        ),
    ),
    ChapterDef(
        id="kinetics-of-thermal-decomposition",
        title="Kinetics of thermal decomposition",
        toc_label="B. Kinetics of thermal decomposition",
        printed_first=4,
        printed_last=10,
        heading_patterns=(
            r"^B\.\s*Kinetics of [Tt]hermal [Dd]ecomposition\b",
        ),
        end_heading_patterns=(
            r"^C\.\s*Suggestions for [Ee]xperimental [Ww]ork\b",
        ),
        subsections=(
            ChapterSubsection("General", 4, "1"),
            ChapterSubsection(
                "Mechanism of endothermic solid state decomposition", 4, "2"
            ),
            ChapterSubsection("Kinetic equations", 4, "(a)"),
            ChapterSubsection(
                "Surface area changes during decomposition", 6, "(b)"
            ),
            ChapterSubsection("The effect of pressure on rate", 7, "3"),
            ChapterSubsection("Activation energy", 8, "4"),
            ChapterSubsection(
                "The effect of method of preparation on rate", 8, "5"
            ),
            ChapterSubsection("The effect of heat transfer on rate", 9, "6"),
            ChapterSubsection(
                "The influence of crystal defect structure on the rate of "
                "decomposition",
                9,
                "7",
            ),
        ),
    ),
    ChapterDef(
        id="suggestions-for-experimental-work",
        title="Suggestions for experimental work",
        toc_label="C. Suggestions for experimental work",
        printed_first=10,
        printed_last=11,
        heading_patterns=(
            r"^C\.\s*Suggestions for [Ee]xperimental [Ww]ork\b",
        ),
        end_heading_patterns=(
            r"^Units,\s*Symbols,\s*and\s*Abbreviations\b",
            r"^Units,\s*symbols,\s*and\s*abbreviations\b",
        ),
    ),
    ChapterDef(
        id="units-symbols-and-abbreviations",
        title="Units, symbols, and abbreviations",
        toc_label="Units, symbols, and abbreviations",
        printed_first=11,
        printed_last=11,
        heading_patterns=(
            r"^Units,\s*Symbols,\s*and\s*Abbreviations\b",
            r"^Units,\s*symbols,\s*and\s*abbreviations\b",
        ),
        end_heading_patterns=(
            r"^CO2,\s*CO,\s*and\s*O2\b",
            r"^CO\s*2,\s*CO,\s*and\s*O\s*2\b",
        ),
    ),
    ChapterDef(
        id="references",
        title="References",
        toc_label="References",
        printed_first=26,
        printed_last=36,
        heading_patterns=(r"^References\b",),
        end_heading_patterns=(),
        kind="references",
    ),
)


_CHAPTERS_7: tuple[ChapterDef, ...] = (
    ChapterDef(
        id="introduction",
        title="Introduction",
        toc_label="A. Introduction",
        printed_first=1,
        printed_last=1,
        heading_patterns=(
            r"^A\.\s*Introduction\b",
            r"^The Sulfates\b",
        ),
        end_heading_patterns=(r"^B\.\s*Phase transitions\b",),
    ),
    ChapterDef(
        id="phase-transitions",
        title="Phase transitions",
        toc_label="B. Phase transitions",
        printed_first=1,
        printed_last=2,
        heading_patterns=(r"^B\.\s*Phase transitions\b",),
        end_heading_patterns=(r"^C\.\s*Density\b",),
        subsections=(
            ChapterSubsection("Solid transitions", 1, "1"),
            ChapterSubsection("Melting points", 1, "2"),
        ),
    ),
    ChapterDef(
        id="density",
        title="Density",
        toc_label="C. Density",
        printed_first=2,
        printed_last=2,
        heading_patterns=(r"^C\.\s*Density\b",),
        end_heading_patterns=(r"^D\.\s*Decomposition equilibria\b",),
    ),
    ChapterDef(
        id="decomposition-equilibria",
        title="Decomposition equilibria",
        toc_label="D. Decomposition equilibria",
        printed_first=2,
        printed_last=3,
        heading_patterns=(r"^D\.\s*Decomposition equilibria\b",),
        end_heading_patterns=(
            r"^E\.\s*Kinetics of [Tt]hermal [Dd]ecomposition\b",
        ),
    ),
    ChapterDef(
        id="kinetics-of-thermal-decomposition",
        title="Kinetics of thermal decomposition",
        toc_label="E. Kinetics of thermal decomposition",
        printed_first=3,
        printed_last=4,
        heading_patterns=(
            r"^E\.\s*Kinetics of [Tt]hermal [Dd]ecomposition\b",
        ),
        end_heading_patterns=(
            r"^Units,\s*Symbols,\s*and\s*Abbreviations\b",
            r"^Units,\s*symbols,\s*and\s*abbreviations\b",
        ),
    ),
    ChapterDef(
        id="units-symbols-and-abbreviations",
        title="Units, symbols, and abbreviations",
        toc_label="Units, symbols, and abbreviations",
        printed_first=4,
        printed_last=4,
        heading_patterns=(
            r"^Units,\s*Symbols,\s*and\s*Abbreviations\b",
            r"^Units,\s*symbols,\s*and\s*abbreviations\b",
        ),
        end_heading_patterns=(
            r"^SO3,?\s*SO2,?\s*and\s*O2\b",
            r"^SO\s*3\b",
        ),
    ),
    ChapterDef(
        id="appendix",
        title="Appendix",
        toc_label="Appendix",
        printed_first=35,
        printed_last=36,
        heading_patterns=(
            r"^Relative [Tt]hermal [Ss]tability of [Ss]ome [Ss]ulfates\b",
        ),
        end_heading_patterns=(r"^References\b",),
        subsections=(
            ChapterSubsection(
                "Relative thermal stability of some sulfates", 35
            ),
            ChapterSubsection(
                "Arrhenius activation energies for the thermal dissociation "
                "of some inorganic sulfates",
                36,
            ),
            ChapterSubsection("Melting points in increasing order", 36),
            ChapterSubsection("Boiling points", 36),
        ),
        kind="appendix",
    ),
    ChapterDef(
        id="references",
        title="References",
        toc_label="References",
        printed_first=37,
        printed_last=42,
        heading_patterns=(r"^References\b",),
        end_heading_patterns=(),
        kind="references",
    ),
)
