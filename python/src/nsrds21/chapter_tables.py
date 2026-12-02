"""Extract structured tables from NSRDS-21 chapter OCR.

Prefer Surya ``page-NNNN.ocr.json`` HTML ``<table>`` blocks (caption from the
preceding ``TABLE …`` text block). Fall back to splitting linearized chapter
``.txt`` on ``TABLE`` headings when HTML tables are missing.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Optional

from nsrds21.benson_indexes import BensonIndexes
from nsrds21.chapter_toc import ChapterDef, pdf_span
from nsrds21.page_selections import PRINTED_TO_PDF_OFFSET
from nsrds21.ring_image_label import RingImageLabel

_TABLE_CAPTION = re.compile(
    r"^\s*TABLE\s+(?P<label>[IVX]+-\d+|[A-D]-\d+)\.?\s*(?P<title>.*)$",
    re.I,
)
_RING_CORRECTIONS = re.compile(
    r"^\s*Corrections\s+to\s+be\s+[Aa]pplied\s+to\s+Ring\s+Compound\s+Estimates\s*$",
    re.I,
)
_TR = re.compile(r"<tr\b[^>]*>(.*?)</tr>", re.I | re.S)
_TD = re.compile(r"<t[hd]\b[^>]*>(.*?)</t[hd]>", re.I | re.S)
_MATH = re.compile(r"<math\b[^>]*>(.*?)</math>", re.I | re.S)
_SUB = re.compile(r"<sub\b[^>]*>(.*?)</sub>", re.I | re.S)
_SUP = re.compile(r"<sup\b[^>]*>(.*?)</sup>", re.I | re.S)
_TAG = re.compile(r"<[^>]+>")
_IMG = re.compile(r"<img\b[^>]*>", re.I)
_NUM = re.compile(
    r"^\s*\(?\s*(?P<a>[+-]?\d+(?:\.\d+)?)\s*\)?\s*$"
)
_SLUG = re.compile(r"[^a-z0-9]+")

# Same schema as TABLE A-1 / A-2 ring-correction blocks.
_RING_CORRECTION_COLUMNS: tuple[str, ...] = (
    "ring",
    "DeltaHf_298",
    "S_298",
    "Cp_300",
    "Cp_400",
    "Cp_500",
    "Cp_600",
    "Cp_800",
    "Cp_1000",
    "Cp_1500",
)


class ChapterTables:
    """Static extractor for chapter ``tables[]`` entries."""

    @staticmethod
    def extract(
        definition: ChapterDef,
        *,
        ocr_dir: Path,
        chapter_text: str = "",
    ) -> list[dict[str, Any]]:
        """Return tables for ``definition`` (HTML first, text fallback)."""
        tables = ChapterTables._from_ocr_json(definition, ocr_dir=ocr_dir)
        if tables:
            return ChapterTables._dedupe(tables)
        if chapter_text and re.search(r"(?m)^\s*TABLE\s+", chapter_text):
            return ChapterTables._dedupe(
                ChapterTables._from_chapter_text(
                    chapter_text,
                    printed_pages=list(
                        range(definition.printed_first, definition.printed_last + 1)
                    ),
                )
            )
        return []

    @staticmethod
    def _from_ocr_json(
        definition: ChapterDef,
        *,
        ocr_dir: Path,
    ) -> list[dict[str, Any]]:
        offset = PRINTED_TO_PDF_OFFSET
        pdf_first, pdf_last = pdf_span(definition)
        out: list[dict[str, Any]] = []
        pending_caption: Optional[str] = None
        last_table_label: Optional[str] = None
        ring_corrections_active = False
        for pdf_page in range(pdf_first, pdf_last + 1):
            printed = pdf_page - offset if pdf_page > offset else None
            path = ocr_dir / f"page-{pdf_page:04d}.ocr.json"
            if not path.is_file():
                continue
            for block in ChapterTables._load_blocks(path):
                html = str(block.get("html") or "")
                if not html.strip():
                    continue
                if "<table" in html.casefold():
                    for table_html in re.findall(
                        r"<table\b[^>]*>.*?</table>", html, flags=re.I | re.S
                    ):
                        caption = pending_caption
                        force_ring = ring_corrections_active or (
                            ChapterTables._table_has_leading_images(table_html)
                        )
                        if force_ring:
                            parent = last_table_label or "A-2"
                            caption = (
                                f"TABLE {parent}. Corrections to be Applied "
                                "to Ring Compound Estimates"
                            )
                        parsed = ChapterTables._parse_html_table(
                            table_html,
                            caption=caption,
                            printed_page=printed,
                            ring_corrections=force_ring,
                        )
                        if parsed:
                            out.append(parsed)
                            if parsed.get("label") and not force_ring:
                                last_table_label = str(parsed["label"])
                        pending_caption = None
                    continue
                plain = ChapterTables._html_to_text(html)
                if _RING_CORRECTIONS.match(plain.strip()):
                    ring_corrections_active = True
                    parent = last_table_label or "A-2"
                    pending_caption = (
                        f"TABLE {parent}. Corrections to be Applied "
                        "to Ring Compound Estimates"
                    )
                    continue
                cap = ChapterTables._match_caption(plain)
                if cap:
                    # A new numbered TABLE ends the ring-corrections subsection
                    # unless the next HTML table is itself image-led (handled above).
                    ring_corrections_active = False
                    pending_caption = cap
                    label, _title = ChapterTables._split_caption(cap)
                    if label:
                        last_table_label = label
        return out

    @staticmethod
    def _from_chapter_text(
        text: str,
        *,
        printed_pages: list[int],
    ) -> list[dict[str, Any]]:
        """Split linearized chapter text on TABLE captions into row matrices."""
        lines = text.splitlines()
        spans: list[tuple[str, int, int]] = []
        for idx, line in enumerate(lines):
            if ChapterTables._match_caption(line.strip()):
                spans.append((line.strip(), idx, idx))
        if not spans:
            return []
        # Close each span at the next TABLE or end
        closed: list[tuple[str, list[str]]] = []
        for i, (caption, start, _) in enumerate(spans):
            end = spans[i + 1][1] if i + 1 < len(spans) else len(lines)
            body = [ln.strip() for ln in lines[start + 1 : end] if ln.strip()]
            # Drop lone folio numbers
            body = [ln for ln in body if not re.fullmatch(r"\d{1,3}", ln)]
            closed.append((caption, body))
        out: list[dict[str, Any]] = []
        default_page = printed_pages[0] if printed_pages else None
        for caption, body in closed:
            if len(body) < 2:
                continue
            # First non-footnote line as header candidate
            header_idx = 0
            while header_idx < len(body) and re.match(
                r"^[a-z]\s", body[header_idx]
            ):
                header_idx += 1
            if header_idx >= len(body):
                continue
            header = ChapterTables._split_text_row(body[header_idx])
            rows: list[list[Any]] = []
            for ln in body[header_idx + 1 :]:
                if ChapterTables._match_caption(ln):
                    break
                if re.match(r"^[a-z]\s", ln) or ln.startswith("\\text{"):
                    continue
                cells = ChapterTables._split_text_row(ln)
                if len(cells) < 2:
                    continue
                rows.append([ChapterTables._coerce_cell(c) for c in cells])
            if not rows:
                continue
            label, title = ChapterTables._split_caption(caption)
            columns = [ChapterTables._column_name(c, i) for i, c in enumerate(header)]
            ChapterTables._index_group_column(columns, rows)
            out.append(
                {
                    "id": ChapterTables._table_id(label, title, default_page),
                    "label": label,
                    "title": title or caption,
                    "printed_page": default_page,
                    "columns": columns,
                    "rows": rows,
                    "row_count": len(rows),
                    "table_source": "chapter-text",
                }
            )
        return out

    @staticmethod
    def _index_group_column(
        columns: list[str], rows: list[list[Any]]
    ) -> None:
        """Rewrite Benson centers in every string cell (source-wide index rule)."""
        for row in rows:
            for i, cell in enumerate(row):
                if isinstance(cell, str):
                    # Tight dashes on leading group/ring/radical column only.
                    tight = bool(
                        columns
                        and i == 0
                        and columns[0] in {"group", "ring", "radical"}
                    )
                    row[i] = (
                        BensonIndexes.normalize_group_label(cell)
                        if tight
                        else BensonIndexes.normalize(cell)
                    )

    @staticmethod
    def _parse_html_table(
        html: str,
        *,
        caption: Optional[str],
        printed_page: Optional[int],
        ring_corrections: bool = False,
    ) -> Optional[dict[str, Any]]:
        raw_rows = ChapterTables._table_rows(html)
        if len(raw_rows) < 1:
            return None
        image_cells: list[dict[str, Any]] = []
        has_header = ChapterTables._looks_like_header_row(raw_rows[0])
        if ring_corrections or not has_header:
            columns = list(_RING_CORRECTION_COLUMNS)
            data_start = 0 if (ring_corrections or not has_header) else 1
            if has_header and not ring_corrections:
                data_start = ChapterTables._data_start_index(raw_rows)
                header = ChapterTables._flatten_header(raw_rows)
                columns = [
                    ChapterTables._column_name(c, i) for i, c in enumerate(header)
                ]
            elif has_header and ring_corrections:
                # Drop spurious Group/Cp header rows; keep thermo column count.
                data_start = ChapterTables._data_start_index(raw_rows)
        else:
            header = ChapterTables._flatten_header(raw_rows)
            data_start = ChapterTables._data_start_index(raw_rows)
            columns = [
                ChapterTables._column_name(c, i) for i, c in enumerate(header)
            ]

        rows: list[list[Any]] = []
        for row in raw_rows[data_start:]:
            if not row or not any(str(c).strip() for c in row):
                continue
            joined = " ".join(str(c) for c in row).casefold()
            if joined in {"", "atm"}:
                continue
            if all(
                re.fullmatch(r"\d{3,4}", str(c).strip() or "")
                for c in row
                if str(c).strip()
            ):
                continue
            cells = [ChapterTables._coerce_cell(c) for c in row]
            while cells and cells[-1] in (None, ""):
                cells.pop()
            # Image-only first cell may coerce to None if alt empty — keep row
            # when remaining thermo cells exist.
            if len(cells) < 1:
                continue
            if len(cells) == 1 and cells[0] is None:
                continue
            rows.append(cells)
        if not rows:
            return None

        label, title = ChapterTables._split_caption(caption or "")
        if ring_corrections:
            title = "Corrections to be Applied to Ring Compound Estimates"
            if not label:
                label = "A-2"
        if not label:
            label = f"p{printed_page}" if printed_page else "table"
            title = title or (caption or "Untitled table")

        if ring_corrections:
            columns = list(_RING_CORRECTION_COLUMNS)

        widths = [len(r) for r in rows]
        target = max(len(columns), max(widths) if widths else 0)
        if len(columns) < target:
            columns.extend(
                ChapterTables._column_name("", len(columns) + i)
                for i in range(target - len(columns))
            )
        elif len(columns) > target:
            columns = columns[:target]
        for row in rows:
            if len(row) < target:
                row.extend([None] * (target - len(row)))
            elif len(row) > target:
                del row[target:]
        image_cells = ChapterTables._collect_image_cells(
            html, data_start=data_start, columns=columns
        )
        if ring_corrections and image_cells:
            # A-2 oxygen rings: Surya alts are geometry paraphrases only.
            # Bind the classic ROP monomer series by printed image order.
            image_cells = RingImageLabel.apply_oxygen_ring_series(image_cells)
        for meta in image_cells:
            ri = meta.get("row")
            if isinstance(ri, int) and 0 <= ri < len(rows):
                rows[ri][0] = meta.get("recognized") or meta.get("alt")

        ChapterTables._index_group_column(columns, rows)
        payload: dict[str, Any] = {
            "id": ChapterTables._table_id(label, title, printed_page),
            "label": label,
            "title": title or caption or "Untitled table",
            "printed_page": printed_page,
            "columns": columns,
            "rows": rows,
            "row_count": len(rows),
            "table_source": "ocr-json-html",
        }
        if ring_corrections:
            payload["kind"] = "ring_corrections"
        if image_cells:
            payload["image_cells"] = image_cells
        return payload

    @staticmethod
    def _flatten_header(raw_rows: list[list[str]]) -> list[str]:
        """Combine rowspan/colspan header rows into one column name list."""
        if not raw_rows:
            return []
        first = [c.strip() for c in raw_rows[0]]
        # If second row is only temperatures, append those as Cp_<T>
        if len(raw_rows) > 1:
            second = [c.strip() for c in raw_rows[1]]
            if second and all(
                re.fullmatch(r"\d{3,4}", c) or not c for c in second
            ):
                temps = [c for c in second if c]
                # Replace trailing Cp / C°p colspan placeholder with Cp_T columns
                out: list[str] = []
                consumed_cp = False
                for cell in first:
                    low = cell.casefold().replace(" ", "")
                    if (
                        not consumed_cp
                        and low
                        and (
                            low.startswith("c")
                            and "p" in low
                            or "c°p" in cell.casefold()
                            or "cp" in low
                        )
                        and "delta" not in low
                        and "h" not in low[:3]
                    ):
                        out.extend(f"Cp_{t}" for t in temps)
                        consumed_cp = True
                    elif cell:
                        out.append(cell)
                if consumed_cp:
                    return out
                return first + temps
        return [c for c in first if c]

    @staticmethod
    def _data_start_index(raw_rows: list[list[str]]) -> int:
        if not raw_rows:
            return 0
        if not ChapterTables._looks_like_header_row(raw_rows[0]):
            return 0
        if len(raw_rows) < 2:
            return 1
        second = [c.strip() for c in raw_rows[1]]
        if second and all(re.fullmatch(r"\d{3,4}", c) or not c for c in second):
            return 2
        return 1

    @staticmethod
    def _looks_like_header_row(row: list[str]) -> bool:
        blob = " ".join(str(c) for c in row).casefold()
        if not blob.strip():
            return False
        return any(
            k in blob
            for k in (
                "group",
                "ring (",
                "ring(",
                "radical",
                "reactant",
                "bond",
                "delta h",
                "δh",
                "Δh",
            )
        ) or bool(re.search(r"\bc_?p\b|c°p", blob))

    @staticmethod
    def _table_has_leading_images(html: str) -> bool:
        """True when body cells in column 0 are structure ``<img>`` diagrams."""
        img_rows = 0
        for tr in _TR.finditer(html):
            tds = list(_TD.finditer(tr.group(1)))
            if not tds:
                continue
            first = tds[0].group(1)
            if RingImageLabel.cell_has_image(first):
                img_rows += 1
        return img_rows >= 2

    @staticmethod
    def _collect_image_cells(
        html: str,
        *,
        data_start: int,
        columns: list[str],
    ) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        body_index = -1
        for tr_i, tr in enumerate(_TR.finditer(html)):
            if tr_i < data_start:
                continue
            body_index += 1
            tds = list(_TD.finditer(tr.group(1)))
            if not tds:
                continue
            first = tds[0].group(1)
            alt = RingImageLabel.extract_alt(first)
            if not alt and not RingImageLabel.cell_has_image(first):
                continue
            out.append(
                {
                    "row": body_index,
                    "column": columns[0] if columns else "ring",
                    "alt": alt,
                    "recognized": RingImageLabel.clean_alt(alt),
                    "source": "ocr-img-alt",
                }
            )
        return out

    @staticmethod
    def _load_blocks(path: Path) -> list[dict[str, Any]]:
        data = json.loads(path.read_text(encoding="utf-8"))
        blocks = data.get("blocks")
        return blocks if isinstance(blocks, list) else []

    @staticmethod
    def _table_rows(html: str) -> list[list[str]]:
        rows: list[list[str]] = []
        for tr in _TR.finditer(html):
            cells = [
                ChapterTables._html_to_text(td.group(1))
                for td in _TD.finditer(tr.group(1))
            ]
            if cells:
                rows.append(cells)
        return rows

    @staticmethod
    def _html_to_text(html: str) -> str:
        """Plain text for table cells; images → recognised ring labels."""
        # Structure diagrams: prefer Surya alt recognition over dropping the cell.
        img_label = RingImageLabel.label_from_cell_html(html)
        text = _IMG.sub(" ", html)
        text = _MATH.sub(lambda m: m.group(1), text)
        text = _SUB.sub(
            lambda m: BensonIndexes.sub_html_to_index(m.group(1)), text
        )
        text = _SUP.sub(lambda m: m.group(1), text)
        text = text.replace("&nbsp;", " ").replace("&amp;", "&")
        text = _TAG.sub(" ", text)
        text = re.sub(r"\s+", " ", text).strip()
        if img_label and not text:
            return img_label
        if img_label and text:
            return img_label
        return text

    @staticmethod
    def _match_caption(plain: str) -> Optional[str]:
        m = _TABLE_CAPTION.match(plain.strip())
        if not m:
            return None
        return plain.strip()

    @staticmethod
    def _split_caption(caption: str) -> tuple[Optional[str], str]:
        m = _TABLE_CAPTION.match(caption.strip()) if caption else None
        if not m:
            return None, caption.strip()
        label = m.group("label").upper()
        title = m.group("title").strip()
        title = re.sub(r"\s*-\s*Continued\s*$", "", title, flags=re.I).strip()
        title = re.sub(r"\s+", " ", title)
        return label, title or f"TABLE {label}"

    @staticmethod
    def _table_id(
        label: Optional[str], title: str, printed_page: Optional[int]
    ) -> str:
        base = (label or "table").casefold().replace("_", "-")
        slug = _SLUG.sub("-", title.casefold()).strip("-")[:48]
        page = f"-p{printed_page}" if printed_page is not None else ""
        if slug:
            return f"{base}-{slug}{page}".strip("-")
        return f"{base}{page}".strip("-") or "table"

    @staticmethod
    def _column_name(raw: str, index: int) -> str:
        text = re.sub(r"\s+", " ", (raw or "").strip())
        if not text:
            return f"col_{index}"
        # Already flattened Cp_<T> headers
        if re.fullmatch(r"Cp_\d{3,4}", text, re.I):
            return f"Cp_{text.split('_', 1)[1]}"
        low = text.casefold()
        if re.fullmatch(r"\d{3,4}", text):
            return f"Cp_{text}"
        if "group" in low:
            return "group"
        if "ring" in low:
            return "ring"
        if "radical" in low:
            return "radical"
        if "delta" in low and "h" in low:
            return "DeltaHf_298"
        if low.startswith("s") and "298" in low:
            return "S_298"
        if re.fullmatch(r"c°?_?p", low) or low in {"cp", "c°p"}:
            return "Cp"
        slug = _SLUG.sub("_", text.casefold()).strip("_")
        return slug[:40] or f"col_{index}"

    @staticmethod
    def _coerce_cell(value: str) -> Any:
        text = (value or "").strip()
        if not text:
            return None
        # Footnote markers alone
        if re.fullmatch(r"[a-z]\d?", text, re.I):
            return text
        m = _NUM.match(text.replace("−", "-").replace("–", "-"))
        if m:
            try:
                num = float(m.group("a"))
                if num.is_integer() and "." not in m.group("a"):
                    return int(num)
                return num
            except ValueError:
                return text
        return text

    @staticmethod
    def _split_text_row(line: str) -> list[str]:
        # Prefer 2+ space splits; else single spaces when many numeric tokens
        if re.search(r"\s{2,}", line):
            return [p.strip() for p in re.split(r"\s{2,}", line) if p.strip()]
        return [p for p in line.split() if p]

    @staticmethod
    def _dedupe(tables: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen: set[tuple[Any, ...]] = set()
        out: list[dict[str, Any]] = []
        for table in tables:
            key = (
                table.get("label"),
                table.get("printed_page"),
                table.get("title"),
                table.get("row_count"),
            )
            if key in seen:
                continue
            seen.add(key)
            out.append(table)
        return out
