"""Split NSRDS chapter ``References`` text into one array item per citation.

Printed lists use ``[n]`` / ``[na]`` markers (e.g. ``[25a]``). Inline cross-cites
inside a body (``… of [1] containing …``) are not entry starts — only markers
followed by an author-like capital start a new item. Trailing GPO / NBS
announcement fluff is dropped.

Shared by Stern NSRDS-7/30 and NSRDS-21 chapter parsers.

Refs:
  [74] NSRDS21
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from typing import Any, Optional


# Entry start: [12] / [25a] then optional space and a capital (author / org).
_ENTRY_START = re.compile(r"\[(\d+[a-z]?)\](?=\s*[A-Z])")
# Cut only line-leading backmatter. Do not match GPO inside a citation
# ("… (U.S. Government Printing Office, Washington …)").
_BACKMATTER = re.compile(
    r"(?:"
    r"(?:^|\n)\s*U\.?\s*S\.?\s+GOVERNMENT\s+PRINTING\s+OFFICE\b"
    r"|(?:^|\n)\s*Announcement\s+of\s+New\s+Publications\b"
    r"|(?:^|\n)\s*THE\s+NATIONAL\s+BUREAU\s+OF\s+STANDARDS\b"
    r"|(?:^|\n)\s*NBS\s+TECHNICAL\s+PUBLICATIONS\b"
    r"|(?:^|\n)\s*Publications\s+in\s+the\s+National\s+Standard\s+Reference\s+Data\b"
    r")",
    re.I,
)
_HEADING = re.compile(
    r"(?im)^\s*References(?:\s+to\s+Sections\s+I-VI\s+and\s+Appendices)?\s*$"
)


class ChapterReferences:
    """Static helpers: bibliography text → ``[{id, text}, …]``."""

    @staticmethod
    def parse(text: str) -> list[dict[str, str]]:
        """Return one object per printed reference (``id`` + citation ``text``)."""
        body = ChapterReferences._bibliography_body(text)
        if not body:
            return []
        matches = list(_ENTRY_START.finditer(body))
        if not matches:
            return []
        out: list[dict[str, str]] = []
        for i, match in enumerate(matches):
            start = match.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
            citation = ChapterReferences._normalize(body[start:end])
            if not citation:
                continue
            out.append({"id": match.group(1), "text": citation})
        return out

    @staticmethod
    def attach(
        chapter: dict[str, Any],
        *,
        text: Optional[str] = None,
    ) -> dict[str, Any]:
        """
        When ``kind == \"references\"``, set ``references`` + ``reference_count``.

        Non-reference chapters are returned unchanged.
        """
        if chapter.get("kind") != "references":
            return chapter
        source = text if text is not None else str(chapter.get("text") or "")
        refs = ChapterReferences.parse(source)
        chapter["references"] = refs
        chapter["reference_count"] = len(refs)
        return chapter

    @staticmethod
    def _bibliography_body(text: str) -> str:
        raw = (text or "").strip()
        if not raw:
            return ""
        # Drop leading chapter heading line(s).
        lines = raw.splitlines()
        while lines and (
            not lines[0].strip()
            or _HEADING.match(lines[0].strip())
            or lines[0].strip().casefold() in {"references"}
        ):
            lines.pop(0)
        body = "\n".join(lines).strip()
        cut = _BACKMATTER.search(body)
        if cut:
            body = body[: cut.start()].rstrip()
        return body

    @staticmethod
    def _normalize(citation: str) -> str:
        text = re.sub(r"\s+", " ", (citation or "").strip())
        return text.strip(" ;,")
