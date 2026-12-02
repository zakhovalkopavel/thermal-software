"""Parse NSRDS-21 narrative chapters into typed JSON objects.

Each chapter carries printed page bounds, TOC subsections, body text,
equations (latex + expression + boundaries), and structured ``tables[]`` when
OCR HTML (or linearized ``TABLE`` captions) are present. Reaction data sheets
are not included — they live under ``dataset/reactions/``.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Optional

from nsrds21.benson_indexes import BensonIndexes
from nsrds21.chapter_equations import ChapterEquations
from stern_nsrds.chapter_references import ChapterReferences
from nsrds21.chapter_tables import ChapterTables
from nsrds21.chapter_toc import ChapterDef, chapters, pdf_span
from nsrds21.page_selections import PRINTED_TO_PDF_OFFSET
from references import RefKey


class ChapterParser:
    """Build ``dataset/chapters/*.json`` (+ index) from OCR page texts."""

    @staticmethod
    def build(
        *,
        ocr_dir: Path,
        chapters_dir: Path,
    ) -> list[dict[str, Any]]:
        """Parse all TOC chapters and write one JSON each."""
        pages = ChapterParser._load_pages(ocr_dir)
        chapters_dir.mkdir(parents=True, exist_ok=True)
        out: list[dict[str, Any]] = []
        for definition in chapters():
            chapter = ChapterParser.parse_one(
                definition,
                pages=pages,
                offset=PRINTED_TO_PDF_OFFSET,
                ocr_dir=ocr_dir,
            )
            path = chapters_dir / f"{definition.id}.json"
            path.write_text(
                ChapterParser._dumps(chapter),
                encoding="utf-8",
            )
            out.append(chapter)
        index = {
            "$comment": (
                "NSRDS-21 narrative / end-matter chapters from the printed "
                "Contents (reaction data sheets live under reactions/)."
            ),
            "ref": RefKey.NSRDS21.value,
            "source": "NSRDS-NBS 21",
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
            ChapterParser._dumps(index),
            encoding="utf-8",
        )
        return out

    @staticmethod
    def parse_one(
        definition: ChapterDef,
        *,
        pages: dict[int, str],
        offset: int,
        ocr_dir: Optional[Path] = None,
    ) -> dict[str, Any]:
        """Parse a single chapter definition against loaded page texts."""
        pdf_first, pdf_last = pdf_span(definition)
        equations: list[dict[str, Any]] = []
        full_parts: list[str] = []
        printed_pages: list[int] = []
        for pdf_page in range(pdf_first, pdf_last + 1):
            text = pages.get(pdf_page) or ""
            if not text.strip():
                continue
            printed = pdf_page - offset if pdf_page > offset else None
            sliced = ChapterParser._slice_page(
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
                ChapterEquations.extract(
                    sliced,
                    printed_page=printed,
                )
            )
        equations = ChapterParser._dedupe_equations(equations)
        # Source-wide rule: Benson centers always indexed (C_B, not CB).
        equations = BensonIndexes.normalize_tree(equations)
        chapter_text = BensonIndexes.normalize("\n\n".join(full_parts))
        tables: list[dict[str, Any]] = []
        if ocr_dir is not None:
            tables = ChapterTables.extract(
                definition,
                ocr_dir=ocr_dir,
                chapter_text=chapter_text,
            )
        chapter: dict[str, Any] = {
            "id": definition.id,
            "title": definition.title,
            "toc_label": definition.toc_label,
            "kind": definition.kind,
            "ref": RefKey.NSRDS21.value,
            "source": "NSRDS-NBS 21",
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
            found = ChapterParser._find_heading(
                lines, definition.heading_patterns
            )
            start = 0 if found is None else found
        end = len(lines)
        if is_last or definition.end_heading_patterns:
            cut = ChapterParser._find_heading(
                lines,
                definition.end_heading_patterns,
                start_at=(start + 1) if is_first else 0,
            )
            if cut is not None:
                end = cut
        sliced = "\n".join(lines[start:end]).strip()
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
        return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
