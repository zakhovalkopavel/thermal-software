"""Parse Stern NSRDS narrative chapters into typed JSON objects.

Each chapter carries page bounds, TOC subsections, body text, and equations
(with formulas + applicability boundaries when present). NSRDS-7 Appendix also
gets structured ``tables[]`` from OCR HTML (see ``SternAppendixTables``).

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Optional

from stern_nsrds.chapter_references import ChapterReferences
from stern_nsrds.chapter_toc import ChapterDef, chapters_for, pdf_span
from stern_nsrds.paths import printed_to_pdf_offset, ref_key
from stern_nsrds.stern_appendix_tables import SternAppendixTables
from stern_nsrds.stern_chapter_equations import SternChapterEquations


class SternChapterParser:
    """Build ``dataset/chapters/*.json`` (+ index) from OCR page texts."""

    @staticmethod
    def build(
        *,
        source: str,
        ocr_dir: Path,
        chapters_dir: Path,
    ) -> list[dict[str, Any]]:
        """Parse all TOC chapters for ``source`` and write one JSON each."""
        offset = printed_to_pdf_offset(source)
        pages = SternChapterParser._load_pages(ocr_dir)
        chapters_dir.mkdir(parents=True, exist_ok=True)
        out: list[dict[str, Any]] = []
        for definition in chapters_for(source):
            chapter = SternChapterParser.parse_one(
                definition,
                pages=pages,
                source=source,
                offset=offset,
                ocr_dir=ocr_dir,
            )
            path = chapters_dir / f"{definition.id}.json"
            path.write_text(
                SternChapterParser._dumps(chapter),
                encoding="utf-8",
            )
            out.append(chapter)
        index = {
            "$comment": (
                "Stern narrative / end-matter chapters from the printed "
                "Contents (compound data live under compounds/)."
            ),
            "ref": ref_key(source),
            "source": f"NSRDS-NBS {source}",
            "count": len(out),
            "chapters": [
                {
                    "id": c["id"],
                    "title": c["title"],
                    "toc_label": c["toc_label"],
                    "kind": c["kind"],
                    "printed_pages": c["printed_pages"],
                    "equation_count": len(c.get("equations") or []),
                    "table_count": len(c.get("tables") or []),
                    "reference_count": len(c.get("references") or []),
                    "file": f"chapters/{c['id']}.json",
                }
                for c in out
            ],
        }
        (chapters_dir.parent / "chapters.json").write_text(
            SternChapterParser._dumps(index),
            encoding="utf-8",
        )
        return out

    @staticmethod
    def parse_one(
        definition: ChapterDef,
        *,
        pages: dict[int, str],
        source: str,
        offset: int,
        ocr_dir: Optional[Path] = None,
    ) -> dict[str, Any]:
        """Parse a single chapter definition against loaded page texts."""
        pdf_first, pdf_last = pdf_span(definition, source)
        equations: list[dict[str, Any]] = []
        full_parts: list[str] = []
        printed_pages: list[int] = []
        for pdf_page in range(pdf_first, pdf_last + 1):
            text = pages.get(pdf_page) or ""
            if not text.strip():
                continue
            printed = pdf_page - offset if pdf_page > offset else None
            sliced = SternChapterParser._slice_page(
                text,
                definition=definition,
                is_first=(pdf_page == pdf_first),
                is_last=(pdf_page == pdf_last),
            )
            if not sliced.strip():
                continue
            if printed is not None and printed not in printed_pages:
                printed_pages.append(printed)
            full_parts.append(sliced)
            equations.extend(
                SternChapterEquations.extract(
                    sliced,
                    pdf_page=pdf_page,
                    printed_page=printed,
                )
            )
        # Dedup equations across page overlaps
        equations = SternChapterParser._dedupe_equations(equations)
        tables: list[dict[str, Any]] = []
        if ocr_dir is not None:
            tables = SternAppendixTables.extract(
                definition,
                ocr_dir=ocr_dir,
                source=source,
            )
        chapter_text = "\n\n".join(full_parts)
        chapter: dict[str, Any] = {
            "id": definition.id,
            "title": definition.title,
            "toc_label": definition.toc_label,
            "kind": definition.kind,
            "ref": ref_key(source),
            "source": f"NSRDS-NBS {source}",
            "printed_pages": printed_pages,
            "subsections": [
                {
                    "title": s.title,
                    "label": s.label,
                    "printed_page": s.printed_page,
                }
                for s in definition.subsections
            ],
            "equations": equations,
            "equation_count": len(equations),
            "tables": tables,
            "table_count": len(tables),
            "text": chapter_text,
        }
        return ChapterReferences.attach(chapter, text=chapter_text)

    @staticmethod
    def _load_pages(ocr_dir: Path) -> dict[int, str]:
        pages: dict[int, str] = {}
        for path in sorted(ocr_dir.glob("page-*.txt")):
            if ".pdftotext." in path.name:
                continue
            try:
                pdf_page = int(path.stem.split("-")[1])
            except (IndexError, ValueError):
                continue
            pages[pdf_page] = path.read_text(encoding="utf-8")
        return pages

    @staticmethod
    def _slice_page(
        text: str,
        *,
        definition: ChapterDef,
        is_first: bool,
        is_last: bool,
    ) -> str:
        """Trim page text to the chapter window using heading patterns."""
        lines = text.splitlines()
        start = 0
        if is_first:
            start = SternChapterParser._find_heading(
                lines, definition.heading_patterns
            )
            if start is None:
                # First page of span may still be wholly inside the chapter
                # when the heading was on a previous physical column/page.
                start = 0
        end = len(lines)
        if is_last or definition.end_heading_patterns:
            cut = SternChapterParser._find_heading(
                lines,
                definition.end_heading_patterns,
                start_at=(start + 1) if is_first else 0,
            )
            if cut is not None:
                end = cut
        sliced = "\n".join(lines[start:end]).strip()
        # Drop trailing folio / form-feed noise
        sliced = re.sub(r"\n\d+\s*$", "\n", sliced).strip()
        return sliced

    @staticmethod
    def _find_heading(
        lines: list[str],
        patterns: tuple[str, ...],
        *,
        start_at: int = 0,
    ) -> Optional[int]:
        if not patterns:
            return None
        compiled = [re.compile(p, re.I) for p in patterns]
        for idx in range(max(0, start_at), len(lines)):
            line = lines[idx].strip()
            if not line:
                continue
            # Surya often puts the heading alone on a line
            for cre in compiled:
                if cre.search(line):
                    return idx
        return None

    @staticmethod
    def _dedupe_equations(equations: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen: set[tuple[Any, ...]] = set()
        out: list[dict[str, Any]] = []
        for eq in equations:
            key = (eq.get("number"), eq.get("expression"))
            if key in seen:
                continue
            seen.add(key)
            out.append(eq)
        return out

    @staticmethod
    def _dumps(payload: dict[str, Any]) -> str:
        import json

        return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
