"""
heat_treatment_ocr.zemaitis_formula_list — numbered formulas from Surya math.

Scans ``page-NNNN.ocr.json`` for the Zemaitis handbook and writes a formula
list. Equation numbers are taken from the math block. The page map attaches
the method and appendix when that number or page was paired with a table.

Refs:
  [97] Zemaitis1986
  docs/scripts/OCR_POLICY.md
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from heat_treatment_ocr.source_formula_index import SourceFormulaIndex
from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey
from references import RefKey

_MATH = re.compile(r"<math(?P<attrs>[^>]*)>(?P<body>.*?)</math>", re.I | re.S)
_EQ = re.compile(
    r"(?:\\quad|\\qquad)?\s*\(\s*(?P<num>\d+\.\d+[a-z]?)\s*\)\s*$",
    re.I,
)
_PAGE = re.compile(r"page-(\d{4})\.ocr\.json$", re.I)


class ZemaitisFormulaList:
    """Index display and numbered formulas in the Zemaitis Surya dumps."""

    @staticmethod
    def scan(ocr_dir: Path, page_map: Path | None = None) -> dict[str, Any]:
        """One formula dict per kept math block, in page order."""
        links = ZemaitisFormulaList._links(
            page_map or (ZemaitisPageSurvey.default_dest() / "page-map.json")
        )
        formulas: list[dict[str, Any]] = []
        if not ocr_dir.is_dir():
            raise FileNotFoundError(f"missing Zemaitis OCR: {ocr_dir}")
        for path in sorted(ocr_dir.glob("page-*.ocr.json")):
            match = _PAGE.search(path.name)
            if not match:
                continue
            pdf_page = int(match.group(1))
            payload = json.loads(path.read_text(encoding="utf-8"))
            for block_index, block in enumerate(payload.get("blocks") or []):
                if block.get("skipped"):
                    continue
                html = (block.get("html") or "").strip()
                formulas.extend(
                    ZemaitisFormulaList._block(html, pdf_page, block_index, links)
                )
        numbered = sum(1 for row in formulas if row["equationNumber"])
        return {
            "ref": RefKey.Zemaitis1986.value,
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "formulaCount": len(formulas),
            "numberedCount": numbered,
            "formulas": formulas,
        }

    @staticmethod
    def write(ocr_dir: Path, dest_dir: Path | None = None) -> dict[str, Path]:
        """Write ``formulas.json`` and ``formulas.md`` next to the page map."""
        dest = dest_dir or ZemaitisPageSurvey.default_dest()
        dest.mkdir(parents=True, exist_ok=True)
        report = ZemaitisFormulaList.scan(ocr_dir)
        json_path = dest / "formulas.json"
        md_path = dest / "formulas.md"
        json_path.write_text(
            json.dumps(report, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        md_path.write_text(ZemaitisFormulaList.to_markdown(report), encoding="utf-8")
        return {"json": json_path, "markdown": md_path}

    @staticmethod
    def to_markdown(report: dict[str, Any]) -> str:
        """Numbered equations first, then display math that has no number."""
        lines = [
            "# Zemaitis 1986 — formulas from Surya",
            "",
            "Math blocks in `ocr/page-NNNN.ocr.json`. "
            "The page map supplies the method and appendix when it paired that "
            "equation or page with a table.",
            "",
            f"Generated: `{report['generatedAt']}`",
            "",
            f"Formulas: **{report['formulaCount']}**. "
            f"Numbered: **{report['numberedCount']}**.",
            "",
            "## Numbered",
            "",
        ]
        numbered = [row for row in report["formulas"] if row["equationNumber"]]
        other = [row for row in report["formulas"] if not row["equationNumber"]]
        lines.extend(ZemaitisFormulaList._section(numbered))
        lines.extend(["## Display math without an equation number", ""])
        lines.extend(ZemaitisFormulaList._section(other))
        return "\n".join(lines) + "\n"

    @staticmethod
    def _section(rows: list[dict[str, Any]]) -> list[str]:
        lines: list[str] = []
        for row in rows:
            number = row["equationNumber"] or "—"
            where = ", ".join(
                f"{link['method']} appendix {link['appendix']}" for link in row["links"]
            ) or "not paired with a table"
            lines.append(
                f"- **{number}** · pdf {row['pdfPage']} · {where}"
            )
            lines.append("")
            lines.append(f"  `${row['latex']}$`")
            lines.append("")
        return lines

    @staticmethod
    def _links(page_map: Path) -> dict[str, Any]:
        if not page_map.is_file():
            return {"byEquation": {}, "byPage": {}}
        payload = json.loads(page_map.read_text(encoding="utf-8"))
        by_equation: dict[str, list[dict[str, str]]] = {}
        by_page: dict[int, list[dict[str, str]]] = {}
        for pair in payload.get("pairs") or []:
            link = {"method": pair.get("method") or "", "appendix": pair.get("appendix") or ""}
            for equation in pair.get("equations") or []:
                by_equation.setdefault(str(equation), [])
                if link not in by_equation[str(equation)]:
                    by_equation[str(equation)].append(link)
            for pdf_page in pair.get("formulaPdfPages") or []:
                by_page.setdefault(int(pdf_page), [])
                if link not in by_page[int(pdf_page)]:
                    by_page[int(pdf_page)].append(link)
        return {"byEquation": by_equation, "byPage": by_page}

    @staticmethod
    def _block(
        html: str,
        pdf_page: int,
        block_index: int,
        links: dict[str, Any],
    ) -> list[dict[str, Any]]:
        rows: list[dict[str, Any]] = []
        for match in _MATH.finditer(html):
            latex = SourceFormulaIndex._normalize_latex(match.group("body"))
            if not latex:
                continue
            eq_match = _EQ.search(latex)
            equation = eq_match.group("num") if eq_match else None
            body = _EQ.sub("", latex).rstrip(" .;,").strip() if equation else latex
            attrs = match.group("attrs") or ""
            display = "display" in attrs.lower() or html.lstrip().lower().startswith("<math")
            if not SourceFormulaIndex._is_formula(body, display, equation):
                continue
            tied = list(links["byEquation"].get(equation or "", []))
            for link in links["byPage"].get(pdf_page, []):
                if link not in tied:
                    tied.append(link)
            rows.append(
                {
                    "pdfPage": pdf_page,
                    "blockIndex": block_index,
                    "display": display,
                    "latex": body,
                    "equationNumber": equation,
                    "links": tied,
                }
            )
        return rows
