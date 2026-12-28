"""
heat_treatment_ocr.zemaitis_page_survey — pair formula pages with data pages.

pdftotext orientation of the Zemaitis handbook. Finds numbered equations and
the appendix / table pages those equations use. Does not store coefficients.
A later dataset parse must read Surya ``page-NNNN.txt`` for the reported pages.

Refs:
  docs/scripts/OCR_POLICY.md
  Zemaitis, Clark, Rafal, Scrivner, Handbook of Aqueous Electrolyte
  Thermodynamics, AIChE/DIPPR, Wiley, 1986.
"""

from __future__ import annotations

import json
import re
import subprocess
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from heat_treatment_ocr.paths import report_dir, sources_root
from heat_treatment_ocr.zemaitis_page_record import ZemaitisPageRecord

# Appendix title → method whose numbered equations the table plugs into.
_APPENDIX_METHOD: dict[str, str] = {
    "3.1": "Criss-Cobble",
    "4.1": "Guggenheim",
    "4.2": "Bromley",
    "4.3": "Meissner",
    "4.4": "Pitzer",
    "4.5": "Pitzer",
    "4.6": "Chen",
    "5.1": "Pitzer",
    "9.1": "Beutier-Renon",
    "9.2": "Edwards",
    "9.4": "Brelvi-OConnell",
    "9.5": "Pitzer",
    "B": "Equilibrium",
}

_METHOD_HEAD = re.compile(
    r"\b(GUGGENHEIM|BROMLEY|MEISSNER|PITZER|CHEN)\b(?:'S|’S)?\s+METHOD\b",
    re.I,
)
_SOLO_HEAD: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"DENSITY", re.I), "Density"),
    (re.compile(r"BINARY DENSITY", re.I), "Density"),
    (re.compile(r"MULTICOMPONENT DENSITY", re.I), "Density"),
    (re.compile(r"ENTHALPY", re.I), "Enthalpy"),
    (re.compile(r"EXCESS ENTHALPY", re.I), "Enthalpy"),
    (re.compile(r"WATER ACTIVIT(?:Y|IES)", re.I), "Water-activity"),
    (re.compile(r"CRISS AND COBBLE.*", re.I), "Criss-Cobble"),
    (re.compile(r"SODIUM CHLORIDE SOLUBILITY", re.I), "NaCl-solubility"),
    (re.compile(r"SOLUBILITY EQUILIBRIA.*", re.I), "Equilibrium"),
    (re.compile(r"VAPOR-LIQUID EQUILIBRIA.*", re.I), "Equilibrium"),
    (re.compile(r"EQUILIBRIUM CONSTANTS.*", re.I), "Equilibrium"),
)
_METHOD_NAME = {
    "GUGGENHEIM": "Guggenheim",
    "BROMLEY": "Bromley",
    "MEISSNER": "Meissner",
    "PITZER": "Pitzer",
    "CHEN": "Chen",
}
_SPACED_EQ = re.compile(r"\(\s*(\d+)\s*\.\s*((?:\d\s*)+)\)")
_EQ_AT_EOL = re.compile(r"\((\d+\.\d+)([a-z])?\)\s*$", re.I)
_CITE = re.compile(
    r"(?:equations?|eqs?\.?)\s*((?:\(\d+\.\d+\)(?:\s*(?:,|and|&)\s*)?)+)",
    re.I,
)
_ONE_EQ = re.compile(r"\((\d+\.\d+)\)")
_APPENDIX = re.compile(r"^APPENDIX\s+([A-C]|\d+\s*\.\s*\d+)\b", re.I)
_TABLE = re.compile(r"Table\s+\d+\s*[:.]?[^\n]{0,90}", re.I)
_DECIMAL = re.compile(r"(?<![\w.])[-+]?\d+\.\d+")
_DATA_HINT = re.compile(
    r"(species|molality|substance|maximum\s+I|max\.?\s*m|"
    r"\belectrolyte\b|parameter\s+q|kcal|interaction parameter)",
    re.I,
)
_LEADER = re.compile(r"\.{2,}\s*\d+\s*$", re.M)
_TOC_TABLE = re.compile(r"Table\s+\d+.*\s\d{2,3}\s*$", re.I | re.M)
_YEAR = re.compile(r"\(19\d\d\)")
_SCI = re.compile(r"\d\.\d+E[+-]\d+", re.I)
_SKIP_ROLES = frozenset({"blank", "contents", "references", "index"})
_DATA_ROLES = frozenset({"data", "both"})
_FORMULA_ROLES = frozenset({"formula", "both"})
# In-chapter tables (no appendix title) worth pairing with that section.
_SECTION_METHODS = frozenset(
    {"Density", "Enthalpy", "NaCl-solubility", "Water-activity"}
)
_OCR_FORMULA_ONLY = _SECTION_METHODS
# Activity, equilibrium and standard-state tables stay on the Surya list
# even when the heading match missed their formula pages.
_CORE_APPENDICES = frozenset(
    {"3.1", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "5.1", "B"}
)


class ZemaitisPageSurvey:
    """Classify handbook pages and pair each data block with its formulas."""

    @staticmethod
    def prepare_text(text: str) -> str:
        """Collapse spaced equation numbers such as ``( 4 .5 1 )`` to ``(4.51)``."""

        def _compact(match: re.Match[str]) -> str:
            frac = re.sub(r"\s+", "", match.group(2))
            return f"({match.group(1)}.{frac})"

        return _SPACED_EQ.sub(_compact, text)

    @staticmethod
    def features(text: str) -> dict[str, Any]:
        """Page-local signals. Method and appendix linkage are a later walk."""
        raw = text or ""
        prepared = ZemaitisPageSurvey.prepare_text(raw)
        stripped = prepared.strip()
        equations = ZemaitisPageSurvey._equation_defs(prepared)
        captions = tuple(
            re.sub(r"\s+", " ", cap).strip(" .")
            for cap in _TABLE.findall(prepared)
        )
        decimals = ZemaitisPageSurvey._decimal_count(prepared)
        appendix = ZemaitisPageSurvey._appendix_on_page(prepared)
        hint = _DATA_HINT.search(prepared) is not None
        role = ZemaitisPageSurvey._role(
            stripped,
            prepared,
            equations=equations,
            captions=captions,
            decimals=decimals,
            appendix=appendix,
            hint=hint,
        )
        return {
            "role": role,
            "printedPage": ZemaitisPageSurvey._printed_page(prepared),
            "appendixOnPage": appendix,
            "headingMethod": ZemaitisPageSurvey._heading_method(prepared),
            "equationNumbers": equations,
            "citedEquations": ZemaitisPageSurvey._cited(prepared),
            "tableCaptions": captions[:6],
            "decimalCount": decimals,
        }

    @staticmethod
    def survey_texts(pages: list[str]) -> dict[str, Any]:
        """Walk page texts in order and build the pair report."""
        records: list[ZemaitisPageRecord] = []
        method: str | None = None
        appendix: str | None = None
        for index, text in enumerate(pages, start=1):
            feat = ZemaitisPageSurvey.features(text)
            role = str(feat["role"])
            if role not in _SKIP_ROLES:
                if feat["appendixOnPage"]:
                    appendix = str(feat["appendixOnPage"])
                    mapped = _APPENDIX_METHOD.get(appendix)
                    if mapped:
                        method = mapped
                elif feat["headingMethod"]:
                    method = str(feat["headingMethod"])
                    appendix = None
                if role in _FORMULA_ROLES:
                    appendix = None
                elif role == "other" and appendix and int(feat["decimalCount"]) >= 15:
                    role = "data"
            use_appendix = appendix if role in _DATA_ROLES else None
            use_method = None if role in _SKIP_ROLES else method
            if use_appendix and use_appendix not in _APPENDIX_METHOD:
                use_method = None
            records.append(
                ZemaitisPageRecord(
                    pdf_page=index,
                    printed_page=feat["printedPage"],
                    role=role,
                    method=use_method,
                    appendix=use_appendix,
                    equation_numbers=tuple(feat["equationNumbers"]),
                    cited_equations=tuple(feat["citedEquations"]),
                    table_captions=tuple(feat["tableCaptions"]),
                    decimal_count=int(feat["decimalCount"]),
                )
            )
        return ZemaitisPageSurvey._report(records)

    @staticmethod
    def read_pdf_pages(pdf: Path) -> list[str]:
        """Split a layout pdftotext dump on form feeds. Orientation only."""
        proc = subprocess.run(
            ["pdftotext", "-layout", str(pdf), "-"],
            check=True,
            capture_output=True,
            text=True,
            errors="replace",
            timeout=180,
        )
        parts = proc.stdout.split("\f")
        if parts and not parts[-1].strip():
            parts = parts[:-1]
        return parts

    @staticmethod
    def survey_pdf(pdf: Path) -> dict[str, Any]:
        """Run the orientation survey on one PDF."""
        pages = ZemaitisPageSurvey.read_pdf_pages(pdf)
        report = ZemaitisPageSurvey.survey_texts(pages)
        report["sourcePdf"] = str(pdf)
        report["pageCount"] = len(pages)
        return report

    @staticmethod
    def write_report(report: dict[str, Any], dest_dir: Path) -> dict[str, Path]:
        """Write ``page-map.json`` and ``page-map.md``."""
        dest_dir.mkdir(parents=True, exist_ok=True)
        json_path = dest_dir / "page-map.json"
        md_path = dest_dir / "page-map.md"
        json_path.write_text(
            json.dumps(report, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        md_path.write_text(ZemaitisPageSurvey.to_markdown(report), encoding="utf-8")
        return {"json": json_path, "markdown": md_path}

    @staticmethod
    def default_pdf(root: Path | None = None) -> Path:
        """The Zemaitis handbook in the local quenching source pool."""
        folder = sources_root(root) / "solutions" / "electrolyte-thermodynamics"
        matches = sorted(folder.glob("*lectrolyte*hermodynamic*.pdf"))
        if len(matches) == 1:
            return matches[0]
        raise FileNotFoundError(
            f"expected one Zemaitis handbook PDF in {folder}, found {len(matches)}"
        )

    @staticmethod
    def default_dest(root: Path | None = None) -> Path:
        """Orientation report directory (not a dataset)."""
        return report_dir(root) / "zemaitis-1986"

    @staticmethod
    def to_markdown(report: dict[str, Any]) -> str:
        """Readable pair list for the pages to OCR next."""
        lines = [
            "# Zemaitis 1986 — formula pages and their data pages",
            "",
            "pdftotext orientation only. Coefficients are not stored.",
            "Dataset text for these pages has to come from Surya (`page-ocr`).",
            "",
            f"Generated: `{report['generatedAt']}`",
            "",
            f"PDF pages: **{report['pageCount']}**.",
            "",
            "## Role counts",
            "",
        ]
        for role, count in report["roleCounts"].items():
            lines.append(f"- {role}: {count}")
        lines.extend(["", "## Pairs", ""])
        if not report["pairs"]:
            lines.append("No formula/data pairs.")
        for pair in report["pairs"]:
            appendix = pair["appendix"] or "—"
            lines.append(
                f"### {pair['method']} · appendix {appendix}"
            )
            lines.append("")
            lines.append(
                "Formulas: "
                f"pdf {ZemaitisPageSurvey._ranges(pair['formulaPdfPages'])} "
                f"(printed {ZemaitisPageSurvey._ranges(pair['formulaPrintedPages'])})"
            )
            lines.append("")
            eqs = ", ".join(pair["equations"]) or "—"
            lines.append(f"Equations: {eqs}")
            lines.append("")
            lines.append(
                "Data: "
                f"pdf {ZemaitisPageSurvey._ranges(pair['dataPdfPages'])} "
                f"(printed {ZemaitisPageSurvey._ranges(pair['dataPrintedPages'])})"
            )
            lines.append("")
            for cap in pair["tableCaptions"]:
                lines.append(f"- {cap}")
            if pair["tableCaptions"]:
                lines.append("")
        if report["formulaWithoutData"]:
            lines.extend(["## Formula sections with no table", ""])
            for item in report["formulaWithoutData"]:
                lines.append(
                    f"- **{item['method']}** pdf "
                    f"{ZemaitisPageSurvey._ranges(item['formulaPdfPages'])} "
                    f"equations {', '.join(item['equations']) or '—'}"
                )
            lines.append("")
        lines.extend(
            [
                "## Pages to OCR",
                "",
                "Surya pages (pairs, plus formula sections that have no table yet):",
                "",
                ZemaitisPageSurvey._ranges(report["ocrPages"]),
                "",
            ]
        )
        return "\n".join(lines) + "\n"

    @staticmethod
    def _report(records: list[ZemaitisPageRecord]) -> dict[str, Any]:
        groups: dict[tuple[str, str], list[ZemaitisPageRecord]] = defaultdict(list)
        for rec in records:
            if rec.role not in _DATA_ROLES:
                continue
            if rec.appendix:
                label = _APPENDIX_METHOD.get(rec.appendix, f"Chapter {rec.appendix.split('.')[0]}")
                groups[(label, rec.appendix)].append(rec)
            elif rec.table_captions and rec.method in _SECTION_METHODS:
                groups[(rec.method, "")].append(rec)
        pairs: list[dict[str, Any]] = []
        used_formula_pages: set[int] = set()
        for (method, appendix), rows in groups.items():
            chapter = ZemaitisPageSurvey._appendix_chapter(appendix)
            before = min(row.pdf_page for row in rows)
            matched = ZemaitisPageSurvey._formulas_before(
                records, method=method, chapter=chapter, before=before,
            )
            equations = sorted(
                {eq for _rec, eqs in matched for eq in eqs},
                key=ZemaitisPageSurvey._eq_key,
            )
            formula_rows = [rec for rec, _eqs in matched]
            used_formula_pages.update(rec.pdf_page for rec in formula_rows)
            captions: list[str] = []
            for row in rows:
                for cap in row.table_captions:
                    if cap not in captions:
                        captions.append(cap)
            pairs.append(
                {
                    "method": method,
                    "appendix": appendix or None,
                    "formulaPdfPages": [rec.pdf_page for rec in formula_rows],
                    "formulaPrintedPages": [rec.printed_page for rec in formula_rows],
                    "equations": equations,
                    "dataPdfPages": [row.pdf_page for row in rows],
                    "dataPrintedPages": [row.printed_page for row in rows],
                    "tableCaptions": captions[:8],
                }
            )
        pairs.sort(key=lambda item: (item["method"], item["appendix"] or ""))
        by_method: dict[str, list[ZemaitisPageRecord]] = defaultdict(list)
        for rec in records:
            if rec.role in _FORMULA_ROLES and rec.method and rec.pdf_page not in used_formula_pages:
                by_method[rec.method].append(rec)
        formula_without: list[dict[str, Any]] = []
        for method, rows in sorted(by_method.items()):
            formula_without.append(
                {
                    "method": method,
                    "formulaPdfPages": [rec.pdf_page for rec in rows],
                    "equations": sorted(
                        {eq for rec in rows for eq in rec.equation_numbers},
                        key=ZemaitisPageSurvey._eq_key,
                    ),
                }
            )
        ocr_pages: list[int] = []
        for pair in pairs:
            if pair["formulaPdfPages"] or pair["appendix"] in _CORE_APPENDICES:
                ocr_pages.extend(pair["formulaPdfPages"])
                ocr_pages.extend(pair["dataPdfPages"])
        for item in formula_without:
            if item["method"] in _OCR_FORMULA_ONLY:
                ocr_pages.extend(item["formulaPdfPages"])
        role_counts: dict[str, int] = defaultdict(int)
        for rec in records:
            role_counts[rec.role] += 1
        kept = [
            ZemaitisPageSurvey._page_json(rec)
            for rec in records
            if rec.role not in {"blank", "other"}
        ]
        return {
            "kind": "zemaitis-page-map",
            "orientation": "pdftotext",
            "dataset": False,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "pageCount": len(records),
            "roleCounts": dict(sorted(role_counts.items())),
            "pairs": pairs,
            "formulaWithoutData": formula_without,
            "ocrPages": sorted(set(ocr_pages)),
            "pages": kept,
        }

    @staticmethod
    def _appendix_chapter(appendix: str) -> str | None:
        if not appendix:
            return None
        if appendix[0].isdigit():
            return appendix.split(".", 1)[0]
        if appendix == "B":
            return "3"
        return None

    @staticmethod
    def _formulas_before(
        records: list[ZemaitisPageRecord],
        *,
        method: str | None,
        chapter: str | None,
        before: int,
    ) -> list[tuple[ZemaitisPageRecord, list[str]]]:
        """Formula pages before a table, limited to one method and chapter."""
        matched: list[tuple[ZemaitisPageRecord, list[str]]] = []
        for rec in records:
            if rec.role not in _FORMULA_ROLES or rec.pdf_page >= before:
                continue
            if method is not None and rec.method != method:
                continue
            eqs = [
                eq
                for eq in rec.equation_numbers
                if chapter is None or eq.startswith(f"{chapter}.")
            ]
            if eqs:
                matched.append((rec, eqs))
        return matched

    @staticmethod
    def _page_json(rec: ZemaitisPageRecord) -> dict[str, Any]:
        return {
            "pdfPage": rec.pdf_page,
            "printedPage": rec.printed_page,
            "role": rec.role,
            "method": rec.method,
            "appendix": rec.appendix,
            "equations": list(rec.equation_numbers),
            "citedEquations": list(rec.cited_equations),
            "tableCaptions": list(rec.table_captions),
            "decimalCount": rec.decimal_count,
        }

    @staticmethod
    def _equation_defs(text: str) -> tuple[str, ...]:
        """Right-margin equation numbers on a line that actually defines one."""
        found: list[str] = []
        for raw in text.splitlines():
            stripped = raw.strip()
            if not stripped:
                continue
            match = _EQ_AT_EOL.search(stripped)
            only_number = bool(re.fullmatch(r"\(\d+\.\d+[a-z]?\)", stripped, re.I))
            if match and ZemaitisPageSurvey._plausible_eq(match.group(1)):
                # A wrapped right-margin number sits alone on the line.
                if "=" in stripped or only_number:
                    suffix = (match.group(2) or "").lower()
                    found.append(f"{match.group(1)}{suffix}")
        return tuple(dict.fromkeys(found))

    @staticmethod
    def _plausible_eq(eq: str) -> bool:
        body = eq.rstrip("abcdefghijklmnopqrstuvwxyz")
        major, minor = body.split(".", 1)
        if not major.isdigit() or not minor.isdigit() or len(minor) > 3:
            return False
        return 1 <= int(major) <= 9 and 1 <= int(minor) <= 200

    @staticmethod
    def _cited(text: str) -> tuple[str, ...]:
        found: list[str] = []
        for match in _CITE.finditer(text):
            for eq in _ONE_EQ.findall(match.group(1)):
                if ZemaitisPageSurvey._plausible_eq(eq):
                    found.append(eq)
        return tuple(dict.fromkeys(found))

    @staticmethod
    def _decimal_count(text: str) -> int:
        masked = _ONE_EQ.sub(" ", text)
        return len(_DECIMAL.findall(masked))

    @staticmethod
    def _appendix_on_page(text: str) -> str | None:
        """Appendix title, not a sentence that only mentions the appendix."""
        lines = [" ".join(raw.split()) for raw in text.splitlines() if raw.strip()]
        for index, line in enumerate(lines):
            if len(line) > 40:
                continue
            match = _APPENDIX.match(line.rstrip("."))
            if not match:
                continue
            window = lines[index + 1:index + 8]
            nxt = window[0] if window else ""
            letters = re.sub(r"[^A-Za-z]", "", nxt)
            title = (
                len(letters) >= 8
                and sum(1 for ch in letters if ch.isupper()) / len(letters) >= 0.7
            )
            has_table = any(item.upper().startswith("TABLE") for item in window)
            has_from = any(item.upper().startswith("FROM:") for item in window)
            if not (title or has_table or has_from):
                continue
            token = match.group(1)
            if token.isalpha():
                return token.upper()
            return re.sub(r"\s+", "", token)
        return None

    @staticmethod
    def _heading_method(text: str) -> str | None:
        for raw in text.splitlines():
            line = " ".join(raw.split())
            if not line or len(line) > 70:
                continue
            match = _METHOD_HEAD.search(line)
            if match:
                return _METHOD_NAME[match.group(1).upper()]
            for pattern, name in _SOLO_HEAD:
                if pattern.fullmatch(line):
                    return name
        return None

    @staticmethod
    def _printed_page(text: str) -> int | None:
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        for line in reversed(lines[-6:]):
            if re.fullmatch(r"\d{1,3}", line):
                number = int(line)
                if 1 <= number <= 900:
                    return number
        return None

    @staticmethod
    def _role(
        stripped: str,
        prepared: str,
        *,
        equations: tuple[str, ...],
        captions: tuple[str, ...],
        decimals: int,
        appendix: str | None,
        hint: bool,
    ) -> str:
        if len(stripped) < 40 or "intentionally left blank" in stripped.lower():
            return "blank"
        if (
            "TABLE OF CONTENTS" in prepared.upper()
            or len(_LEADER.findall(prepared)) >= 8
            or len(_TOC_TABLE.findall(prepared)) >= 3
        ):
            return "contents"
        if prepared.upper().lstrip().startswith("INDEX") and decimals < 8:
            return "index"
        if len(_YEAR.findall(prepared)) >= 8 and decimals < 12:
            return "references"
        if len(_SCI.findall(prepared)) >= 10 and appendix is None and not captions:
            return "listing"
        is_formula = bool(equations)
        is_data = (
            bool(appendix)
            or (bool(captions) and decimals >= 6)
            or (decimals >= 18 and hint and not is_formula)
        )
        if is_formula and is_data:
            return "both"
        if is_formula:
            return "formula"
        if is_data:
            return "data"
        return "other"

    @staticmethod
    def _eq_key(eq: str) -> tuple[int, int, str]:
        body = eq.rstrip("abcdefghijklmnopqrstuvwxyz")
        suffix = eq[len(body):]
        major, minor = body.split(".", 1)
        return int(major), int(minor), suffix

    @staticmethod
    def _ranges(pages: list[int | None]) -> str:
        nums = [p for p in pages if isinstance(p, int)]
        if not nums:
            return "—"
        ordered = sorted(set(nums))
        chunks: list[str] = []
        start = ordered[0]
        prev = ordered[0]
        for num in ordered[1:]:
            if num == prev + 1:
                prev = num
                continue
            chunks.append(f"{start}–{prev}" if start != prev else str(start))
            start = prev = num
        chunks.append(f"{start}–{prev}" if start != prev else str(start))
        return ", ".join(chunks)
