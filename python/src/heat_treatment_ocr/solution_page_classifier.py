"""
heat_treatment_ocr.solution_page_classifier — keep one copy of each table.

Methods is the coefficient book. Properties Section I and Equilibria Part I
repeat those tables, so those spans are skipped even when the caption matches.
Interparticle is not classified: the survey records it as skipped.

Refs:
  docs/scripts/OCR_POLICY.md
  [104] AseyevMethods2001
  [102] AseyevProperties1999
  [103] AseyevEquilibria1999
  [105] Matubayasi2014
"""

from __future__ import annotations

import re

from heat_treatment_ocr.solution_page_record import SolutionPageRecord

_TABLE = re.compile(r"Table\s+([0-9]+\.[0-9]+)", re.I)
_APPENDIX = re.compile(r"TABLE\s+A\.?\s*([0-9]+)|Table\s+A\.?\s*([0-9]+)", re.I)
_EQUATION = re.compile(r"\(\s*[0-9]+\.[0-9]+\s*\)")
_FLOATS = re.compile(r"\d+\.\d+")

_COEFFICIENT_TABLES = {
    "1.1": "density",
    "2.4": "activity",
    "2.5": "activity",
    "2.6": "activity",
    "2.7": "activity",
    "3.1": "vapor-pressure",
    "4.1": "heat-capacity",
    "5.1": "thermal-conductivity",
    "6.2": "viscosity",
    "6.3": "electrical-conductivity",
    "6.4": "electrical-conductivity",
    "6.6": "electrical-conductivity",
}
_CHECKPOINT_TABLES = {
    "2.8": "activity",
    "2.9": "activity",
    "2.10": "activity",
    "2.11": "activity",
    "6.1": "viscosity",
    "6.5": "electrical-conductivity",
    "6.7": "electrical-conductivity",
    "6.8": "electrical-conductivity",
}


class SolutionPageClassifier:
    """Assign each draft page to one Surya step, or to skip."""

    @staticmethod
    def classify(source_id: str, pages: list[tuple[int, str]]) -> list[SolutionPageRecord]:
        if source_id == "aseyev-methods":
            return SolutionPageClassifier._methods(pages)
        if source_id == "aseyev-properties":
            return SolutionPageClassifier._properties(pages)
        if source_id == "aseyev-equilibria":
            return SolutionPageClassifier._equilibria(pages)
        if source_id == "matubayasi-2013":
            return SolutionPageClassifier._matubayasi(pages)
        raise KeyError(source_id)

    @staticmethod
    def _methods(pages: list[tuple[int, str]]) -> list[SolutionPageRecord]:
        records: list[SolutionPageRecord] = []
        previous: tuple[str, str] | None = None
        for page, text in pages:
            table_ids = _TABLE.findall(text)
            table_hit = any(
                table_id in _COEFFICIENT_TABLES or table_id in _CHECKPOINT_TABLES
                for table_id in table_ids
            )
            if page >= 330 and not table_hit:
                records.append(_skip("aseyev-methods", page, "references"))
                previous = None
                continue
            if page <= 66:
                records.append(SolutionPageClassifier._methods_formula(page, text))
                previous = None
                continue
            chosen = SolutionPageClassifier._methods_table(page, text, table_ids, previous)
            records.extend(chosen)
            keepers = [row for row in chosen if row.role in {"coefficient", "checkpoint"}]
            if keepers:
                last = keepers[-1]
                previous = (last.role, last.topic)
            else:
                previous = None
        return records

    @staticmethod
    def _methods_formula(page: int, text: str) -> SolutionPageRecord:
        if page <= 2 and not _EQUATION.search(text) and "1.1" not in text:
            return _skip("aseyev-methods", page, "front matter before the numbered formulas")
        if len(text.strip()) < 40:
            return _skip("aseyev-methods", page, "blank formula-span page")
        return SolutionPageRecord(
            "aseyev-methods",
            page,
            "coefficients",
            "formula",
            "formula",
            "numbered formula or worked example",
        )

    @staticmethod
    def _methods_table(
        page: int,
        text: str,
        table_ids: list[str],
        previous: tuple[str, str] | None,
    ) -> list[SolutionPageRecord]:
        found: list[SolutionPageRecord] = []
        for table_id in table_ids:
            if table_id in _CHECKPOINT_TABLES:
                found.append(SolutionPageRecord(
                    "aseyev-methods",
                    page,
                    "coefficients",
                    "checkpoint",
                    _CHECKPOINT_TABLES[table_id],
                    f"Table {table_id} prints a calculated column",
                ))
            elif table_id in _COEFFICIENT_TABLES:
                found.append(SolutionPageRecord(
                    "aseyev-methods",
                    page,
                    "coefficients",
                    "coefficient",
                    _COEFFICIENT_TABLES[table_id],
                    f"Table {table_id}",
                ))
        if found:
            return found
        if table_ids:
            return [_skip(
                "aseyev-methods",
                page,
                f"Table {table_ids[0]} is not a coefficient or checkpoint store",
            )]
        continued = previous is not None and (
            "continued" in text.lower()
            or len(_FLOATS.findall(text)) >= 5
        )
        if continued and previous is not None:
            role, topic = previous
            return [SolutionPageRecord(
                "aseyev-methods",
                page,
                "coefficients",
                role,
                topic,
                "continuation of the previous coefficient table",
            )]
        return [_skip("aseyev-methods", page, "no coefficient caption in the table span")]

    @staticmethod
    def _properties(pages: list[tuple[int, str]]) -> list[SolutionPageRecord]:
        records: list[SolutionPageRecord] = []
        previous: str | None = None
        for page, text in pages:
            if page < 70 or page > 608:
                records.append(_skip(
                    "aseyev-properties",
                    page,
                    "Section I reprints Methods tables" if page < 70 else "references",
                ))
                previous = None
                continue
            if re.match(r"\s*references\b", text, re.I):
                records.append(_skip("aseyev-properties", page, "references"))
                previous = None
                continue
            if re.search(r"index of tables", text, re.I):
                records.append(SolutionPageRecord(
                    "aseyev-properties", page, "surface-tension", "index", "index",
                    "Section II table index",
                ))
                previous = None
                continue
            sigma = bool(re.search(r"surface tension of", text, re.I))
            thermal = bool(re.search(r"thermal conductivity of", text, re.I))
            if sigma and not thermal:
                records.append(_grid("aseyev-properties", page, "surface-tension"))
                previous = "surface-tension"
                continue
            if thermal and not sigma:
                records.append(_grid("aseyev-properties", page, "thermal-conductivity"))
                previous = "thermal-conductivity"
                continue
            if sigma and thermal:
                records.append(_grid("aseyev-properties", page, "surface-tension"))
                records.append(_grid("aseyev-properties", page, "thermal-conductivity"))
                # Follow the last caption on the page for continuation.
                last_sigma = text.lower().rfind("surface tension of")
                last_thermal = text.lower().rfind("thermal conductivity of")
                previous = (
                    "surface-tension" if last_sigma >= last_thermal else "thermal-conductivity"
                )
                continue
            if previous and "continued" in text.lower():
                records.append(SolutionPageRecord(
                    "aseyev-properties", page, previous, "measurement", previous,
                    "continued experimental grid",
                ))
                continue
            records.append(_skip("aseyev-properties", page, "no experimental-grid caption"))
            previous = None
        return records

    @staticmethod
    def _equilibria(pages: list[tuple[int, str]]) -> list[SolutionPageRecord]:
        records: list[SolutionPageRecord] = []
        previous = False
        for page, text in pages:
            if page < 61 or page > 752:
                records.append(_skip(
                    "aseyev-equilibria",
                    page,
                    "Part I reprints Methods formulas" if page < 61 else "references",
                ))
                previous = False
                continue
            if re.match(r"\s*references\b", text, re.I) or (
                re.search(r"(?m)^\s*\d{0,3}\s*REFERENCES\b", text)
                and not re.search(r"(?m)^\s*Table\s+\d", text)
            ):
                records.append(_skip("aseyev-equilibria", page, "references"))
                previous = False
                continue
            if re.search(r"list of tables", text, re.I):
                records.append(SolutionPageRecord(
                    "aseyev-equilibria", page, "equilibria", "index", "index",
                    "list of experimental tables",
                ))
                previous = False
                continue
            if re.search(r"vapor pressure|activity of water|osmotic", text, re.I):
                records.append(SolutionPageRecord(
                    "aseyev-equilibria", page, "equilibria", "measurement", "equilibria",
                    "Part II experimental grid",
                ))
                previous = True
                continue
            if previous and ("continued" in text.lower() or len(_FLOATS.findall(text)) >= 8):
                records.append(SolutionPageRecord(
                    "aseyev-equilibria", page, "equilibria", "measurement", "equilibria",
                    "continued experimental grid",
                ))
                continue
            records.append(_skip("aseyev-equilibria", page, "no experimental-grid caption"))
            previous = False
        return records

    @staticmethod
    def _matubayasi(pages: list[tuple[int, str]]) -> list[SolutionPageRecord]:
        records: list[SolutionPageRecord] = []
        previous: str | None = None
        for page, text in pages:
            # Prefer a line that starts with TABLE A.n over a prose mention.
            numbers = [
                int(match.group(1))
                for match in re.finditer(r"(?im)^TABLE\s+A\.?\s*(\d+)", text)
            ] or [int(a or b) for a, b in _APPENDIX.findall(text)]
            measured = [n for n in numbers if 6 <= n <= 40 or 42 <= n <= 44]
            if measured:
                records.append(SolutionPageRecord(
                    "matubayasi-2013", page, "surface-tension", "measurement", "surface-tension",
                    f"Table A.{measured[0]} measured surface tension",
                ))
                previous = "measurement"
                continue
            if 41 in numbers:
                records.append(SolutionPageRecord(
                    "matubayasi-2013", page, "coefficients", "coefficient", "matubayasi-slope",
                    "Table A.41 smoothed dγ/dm",
                ))
                previous = "slope"
                continue
            if re.search(r"B\s*=\s*\d", text) and re.search(r"647\.\d+", text) and re.search(
                r"surface tension", text, re.I,
            ):
                records.append(SolutionPageRecord(
                    "matubayasi-2013", page, "coefficients", "formula", "matubayasi-water",
                    "water surface-tension equation",
                ))
                previous = None
                continue
            if re.search(
                r"(?:γ|gamma)\s*=\s*(?:γ|gamma).{0,40}d[γg]/dm",
                text,
                re.I | re.S,
            ):
                records.append(SolutionPageRecord(
                    "matubayasi-2013", page, "coefficients", "formula", "matubayasi-linear",
                    "linear surface-tension formula",
                ))
                previous = None
                continue
            if previous and "continued" in text.lower():
                if previous == "slope":
                    records.append(SolutionPageRecord(
                        "matubayasi-2013", page, "coefficients", "coefficient", "matubayasi-slope",
                        "Table A.41 continued",
                    ))
                else:
                    records.append(SolutionPageRecord(
                        "matubayasi-2013", page, "surface-tension", "measurement", "surface-tension",
                        "appendix table continued",
                    ))
                continue
            records.append(_skip("matubayasi-2013", page, "not an appendix table or the water formula"))
            previous = None
        return records


def _skip(source_id: str, page: int, reason: str) -> SolutionPageRecord:
    return SolutionPageRecord(source_id, page, None, "skip", "skip", reason)


def _grid(source_id: str, page: int, step: str) -> SolutionPageRecord:
    return SolutionPageRecord(
        source_id, page, step, "measurement", step, "Section II experimental grid",
    )
