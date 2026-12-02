"""NSRDS-7 Appendix summary tables from Surya HTML ``<table>`` blocks.

The linearized ``page-NNNN.txt`` dump omits most appendix table bodies (two-column
layout). Authoritative digits live in ``page-NNNN.ocr.json`` HTML tables on
printed pp. 35–36 (PDF offset +10).

Tables extracted:
  - Relative thermal stability (PSO3 at 1000 K, with product)
  - Relative thermal stability (PSO3 at 298.15 K)
  - Arrhenius activation energies
  - Melting points in increasing order
  - Boiling points (calculated; none measured)

Refs:
  [77] SternNSRDS7
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Optional

from stern_nsrds.chapter_toc import ChapterDef
from stern_nsrds.parse_ocr_blocks import OcrBlockParser
from stern_nsrds.paths import normalize_source, printed_to_pdf_offset
from stern_nsrds.stern_json_values import SternJsonValues

_SCI = re.compile(
    r"(?P<a>[+-]?\d+(?:\.\d+)?)\s*(?:\\times|×|x)\s*10\s*(?:\^)?\s*"
    r"\{?(?P<e>-?\d+)\}?",
    re.I,
)
_NUM = re.compile(r"[+-]?\d+(?:\.\d+)?")
_CRITERION_T = re.compile(
    r"partial\s+pressure\s+of\s+SO\s*3\s+at\s+"
    r"(?P<t>\d+(?:\.\d+)?)\s*°?\s*K",
    re.I,
)


class SternAppendixTables:
    """Parse NSRDS-7 Appendix HTML tables into typed chapter ``tables``."""

    @staticmethod
    def extract(
        definition: ChapterDef,
        *,
        ocr_dir: Path,
        source: str,
    ) -> list[dict[str, Any]]:
        """Return appendix tables for ``definition``, or ``[]`` when not applicable."""
        if definition.kind != "appendix" or normalize_source(source) != "7":
            return []
        offset = printed_to_pdf_offset(source)
        pdf_first = definition.printed_first + offset
        pdf_last = definition.printed_last + offset
        out: list[dict[str, Any]] = []
        for pdf_page in range(pdf_first, pdf_last + 1):
            printed = pdf_page - offset
            path = ocr_dir / f"page-{pdf_page:04d}.ocr.json"
            if not path.is_file():
                continue
            blocks = SternAppendixTables._load_blocks(path)
            criterion_note: Optional[str] = None
            criterion_T: Optional[float] = None
            for block in blocks:
                html = str(block.get("html") or "")
                if "<table" not in html.casefold():
                    text = OcrBlockParser.html_to_text(html)
                    if "criterion" in text.casefold() and "so3" in text.casefold():
                        criterion_note = SternJsonValues.detex(text)
                        m = _CRITERION_T.search(criterion_note)
                        if m:
                            criterion_T = float(m.group("t"))
                    continue
                for table_html in re.findall(
                    r"<table\b[^>]*>.*?</table>", html, flags=re.I | re.S
                ):
                    parsed = SternAppendixTables._parse_table(
                        table_html,
                        printed_page=printed,
                        criterion_note=criterion_note,
                        criterion_T_K=criterion_T,
                    )
                    if parsed:
                        out.append(parsed)
                    criterion_note = None
                    criterion_T = None
        return SternAppendixTables._dedupe(out)

    @staticmethod
    def _load_blocks(path: Path) -> list[dict[str, Any]]:
        data = json.loads(path.read_text(encoding="utf-8"))
        blocks = data.get("blocks")
        return blocks if isinstance(blocks, list) else []

    @staticmethod
    def _parse_table(
        html: str,
        *,
        printed_page: int,
        criterion_note: Optional[str],
        criterion_T_K: Optional[float],
    ) -> Optional[dict[str, Any]]:
        rows = OcrBlockParser._table_rows(html)
        if len(rows) < 2:
            return None
        cols = [
            re.sub(r"\s+", "", SternJsonValues.detex(c)).casefold()
            for c in rows[0]
            if c and str(c).strip()
        ]
        col_blob = " ".join(cols)

        if (
            any(c.startswith("reactant") for c in cols)
            and any(c.startswith("product") for c in cols)
            and any(c.startswith("ea") for c in cols)
        ):
            return SternAppendixTables._arrhenius(rows, printed_page=printed_page)
        if any(c == "bp" or c.startswith("bp") for c in cols):
            return SternAppendixTables._boiling_points(
                rows, printed_page=printed_page
            )
        if any(c == "mp" or c.startswith("mp") for c in cols):
            return SternAppendixTables._melting_points(
                rows, printed_page=printed_page
            )
        if any(c.startswith("sulfate") for c in cols) and (
            any("so3" in c or c.startswith("pso") for c in cols)
            or "so3" in col_blob
        ):
            has_product = any(c.startswith("product") for c in cols)
            return SternAppendixTables._relative_stability(
                rows,
                printed_page=printed_page,
                has_product=has_product,
                criterion_note=criterion_note,
                criterion_T_K=criterion_T_K,
            )
        return None

    @staticmethod
    def _relative_stability(
        rows: list[list[str]],
        *,
        printed_page: int,
        has_product: bool,
        criterion_note: Optional[str],
        criterion_T_K: Optional[float],
    ) -> Optional[dict[str, Any]]:
        T = criterion_T_K
        if T is None:
            T = 1000.0 if has_product else 298.15
        records: list[dict[str, Any]] = []
        for row in rows[1:]:
            if not row:
                continue
            joined = " ".join(row).casefold()
            if joined in {"atm", ""} or "atm" == joined.strip():
                continue
            if len(row) == 1 and "atm" in joined:
                continue
            sulfate = SternAppendixTables._species(row[0])
            if not sulfate or not re.search(r"[A-Za-z]", sulfate):
                continue
            if has_product:
                if len(row) < 3:
                    continue
                product = SternAppendixTables._species(row[1])
                p_val = SternAppendixTables._pressure(row[2])
                if p_val is None:
                    continue
                records.append(
                    {
                        "sulfate": sulfate,
                        "product": product,
                        "P_SO3_atm": p_val,
                    }
                )
            else:
                if len(row) < 2:
                    continue
                p_val = SternAppendixTables._pressure(row[1])
                if p_val is None:
                    continue
                records.append({"sulfate": sulfate, "P_SO3_atm": p_val})
        if not records:
            return None
        tid = (
            "relative-thermal-stability-1000k"
            if abs(T - 1000.0) < 1.0
            else "relative-thermal-stability-298k"
        )
        columns = (
            ["sulfate", "product", "P_SO3_atm"]
            if has_product
            else ["sulfate", "P_SO3_atm"]
        )
        out: dict[str, Any] = {
            "id": tid,
            "title": "Relative thermal stability of some sulfates",
            "criterion_T_K": T,
            "printed_page": printed_page,
            "columns": columns,
            "records": records,
            "table_source": "ocr-json-html",
        }
        if criterion_note:
            out["criterion"] = criterion_note
        if has_product:
            out["note"] = (
                "In order of increasing stability; products are not always "
                "the first actually formed."
            )
        else:
            out["note"] = (
                "In order of increasing stability; immediate product is the "
                "metal oxide with no change in oxidation number."
            )
        return out

    @staticmethod
    def _arrhenius(
        rows: list[list[str]], *, printed_page: int
    ) -> Optional[dict[str, Any]]:
        records: list[dict[str, Any]] = []
        for row in rows[1:]:
            if not row or len(row) < 3:
                continue
            joined = " ".join(row).casefold()
            if joined.strip() in {"kj", "kj mol-1", ""}:
                continue
            reactant = SternAppendixTables._species(row[0])
            product = SternAppendixTables._species(row[1])
            eas = SternAppendixTables._ea_values(row[2])
            if not reactant or not eas:
                continue
            records.append(
                {
                    "reactant": reactant,
                    "product": product,
                    "Ea_kJ_mol": eas,
                }
            )
        if not records:
            return None
        return {
            "id": "arrhenius-activation-energies",
            "title": (
                "Arrhenius activation energies for the thermal dissociation "
                "of some inorganic sulfates"
            ),
            "printed_page": printed_page,
            "columns": ["reactant", "product", "Ea_kJ_mol"],
            "Ea_unit": "kJ mol-1",
            "records": records,
            "table_source": "ocr-json-html",
        }

    @staticmethod
    def _melting_points(
        rows: list[list[str]], *, printed_page: int
    ) -> Optional[dict[str, Any]]:
        records: list[dict[str, Any]] = []
        for row in rows[1:]:
            if not row or len(row) < 3:
                continue
            joined = " ".join(c for c in row if c).casefold()
            if "°k" in joined or joined.strip() in {"k", "c", ""}:
                continue
            compound = SternAppendixTables._species(row[0])
            mp_k = SternAppendixTables._number(row[1])
            mp_c = SternAppendixTables._number(row[2])
            if not compound or mp_k is None:
                continue
            rec: dict[str, Any] = {"compound": compound, "MP_K": mp_k}
            if mp_c is not None:
                rec["MP_C"] = mp_c
            records.append(rec)
        if not records:
            return None
        return {
            "id": "melting-points-increasing-order",
            "title": "Melting points in increasing order",
            "printed_page": printed_page,
            "columns": ["compound", "MP_K", "MP_C"],
            "records": records,
            "table_source": "ocr-json-html",
        }

    @staticmethod
    def _boiling_points(
        rows: list[list[str]], *, printed_page: int
    ) -> Optional[dict[str, Any]]:
        records: list[dict[str, Any]] = []
        for row in rows[1:]:
            if not row or len(row) < 2:
                continue
            joined = " ".join(c for c in row if c).casefold()
            if "°k" in joined or joined.strip() in {"k", ""}:
                continue
            compound = SternAppendixTables._species(row[0])
            bp_k = SternAppendixTables._number(row[1])
            if not compound or bp_k is None:
                continue
            records.append({"compound": compound, "BP_K": bp_k})
        if not records:
            return None
        return {
            "id": "boiling-points",
            "title": "Boiling points",
            "printed_page": printed_page,
            "columns": ["compound", "BP_K"],
            "note": (
                "None have been measured. Values are calculated from the Law "
                "of Corresponding States by Lorenz and Hertz [70]."
            ),
            "records": records,
            "table_source": "ocr-json-html",
        }

    @staticmethod
    def _species(raw: str) -> str:
        """Plain species label; keep dots in oxysulfates (``2ZnO.3ZnSO4``)."""
        text = SternJsonValues.detex(raw or "")
        # Prefer compact formula token when it does not drop meaningful dots.
        if "." not in text:
            token = SternJsonValues.formula_token(text)
            if token:
                return token
        return re.sub(r"\s+", " ", text).strip()

    @staticmethod
    def _pressure(raw: str) -> Optional[float]:
        text = SternJsonValues.detex(raw or "")
        # Prefer sci match before generic cell (handles large negative exponents).
        m = _SCI.search(text) or _SCI.search(raw or "")
        if m:
            try:
                return float(m.group("a")) * (10.0 ** int(m.group("e")))
            except (ValueError, OverflowError):
                return None
        value = SternJsonValues.cell(text)
        return float(value) if isinstance(value, (int, float)) else None

    @staticmethod
    def _number(raw: str) -> Optional[float]:
        value = SternJsonValues.cell(raw or "")
        if isinstance(value, (int, float)):
            return float(value)
        text = SternJsonValues.detex(raw or "")
        m = _NUM.search(text)
        if not m:
            return None
        try:
            return float(m.group(0))
        except ValueError:
            return None

    @staticmethod
    def _ea_values(raw: str) -> list[float]:
        text = SternJsonValues.detex(raw or "").replace(",", " ")
        out: list[float] = []
        for m in _NUM.finditer(text):
            try:
                out.append(float(m.group(0)))
            except ValueError:
                continue
        return out

    @staticmethod
    def _dedupe(tables: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen: set[str] = set()
        out: list[dict[str, Any]] = []
        for table in tables:
            tid = str(table.get("id") or "")
            if tid in seen:
                continue
            seen.add(tid)
            out.append(table)
        return out
