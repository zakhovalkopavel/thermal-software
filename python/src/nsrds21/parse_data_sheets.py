"""Parse NSRDS-21 reaction data sheets from Surya ``page-NNNN.txt`` dumps.

Captures **all** sheet fields needed for a reusable kinetic dataset (species
thermo block, experimental Arrhenius rows, literature citations, preferred rate
law, notes) — not only the preferred log A / E used for Td estimation.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field
from typing import Any, Optional


_REACTION = re.compile(r"^Reaction:\s*(.+?)\s*$", re.IGNORECASE | re.MULTILINE)
_PREFERRED_BLOCK = re.compile(
    r"Preferred:\s*(.*?)(?=\n\s*Experimental\b|\Z)",
    re.IGNORECASE | re.DOTALL,
)
_LOG_A_E = re.compile(
    r"(?:\\)?log\s*(?:_\{?\\?text\{?)?A\}?\s*(?:est\.?|_\{\\?text\{est\}\})?\s*"
    r"[=—\-:]+\s*([0-9]+(?:\.[0-9]+)?)",
    re.IGNORECASE,
)
_LOG_K = re.compile(
    r"(?:\\)?log\s*k\s*[=—\-:]+\s*([0-9]+(?:\.[0-9]+)?)\s*[—\-,]\s*([0-9]+(?:\.[0-9]+)?)",
    re.IGNORECASE,
)
# Printed AS° / Surya \Delta S^\circ / ΔS° variants
_DELTA = re.compile(
    r"(?:\\Delta|Δ|A)\s*S\s*(?:\^?\\?circ|°)?\s*[=—\-:]+\s*([-+]?[0-9]+(?:\.[0-9]+)?).*?"
    r"(?:\\Delta|Δ|A)\s*H\s*(?:\^?\\?circ|°)?\s*[=—\-:]+\s*([-+]?[0-9]+(?:\.[0-9]+)?).*?"
    r"(?:\\Delta|Δ|A)\s*C\s*(?:_\{?p\}?|[pP])\s*(?:\^?\\?circ|°)?\s*[=—\-:]+\s*"
    r"([-+]?[0-9]+(?:\.[0-9]+)?)",
    re.IGNORECASE | re.DOTALL,
)
# Experimental table row: logA  E  logk ... (line-start or mid-page Surya reorder)
_EXP_ROW = re.compile(
    r"(?:^|\n)\s*([0-9]{1,2}\.[0-9]+|[0-9]{2}\.[0-9]+|[0-9]{1,2})\s+"
    r"([0-9]{2,3}(?:\.[0-9]+)?)\s+"
    r"([-+]?[0-9]+(?:\.[0-9]+)?)\s+"
    r"([^\n]+)",
)
_CITATION = re.compile(
    r"\[(\d+)\]\s+([^\n\[\]]+(?:\n(?!\s*\[\d+\])[^\n\[\]]+)*)",
    re.MULTILINE,
)
_SLUG = re.compile(r"[^a-z0-9]+")


@dataclass
class ExperimentalArrheniusRow:
    log10_A_s: float
    E_kcal_mol: float
    log_k: Optional[float]
    remainder: str


@dataclass
class LiteratureCitation:
    index: int
    text: str


@dataclass
class DataSheet:
    """One reaction data sheet (may span multiple OCR pages)."""

    reaction_id: str
    title: str
    pdf_pages: list[int] = field(default_factory=list)
    printed_pages: list[int] = field(default_factory=list)
    raw_text: str = ""
    stoichiometry_text: Optional[str] = None
    species_thermo_text: Optional[str] = None
    delta_S: Optional[float] = None
    delta_H_kcal_mol: Optional[float] = None
    delta_Cp: Optional[float] = None
    experimental_rows: list[ExperimentalArrheniusRow] = field(default_factory=list)
    literature_citations: list[LiteratureCitation] = field(default_factory=list)
    preferred_log10_A_s: Optional[float] = None
    preferred_E_kcal_mol: Optional[float] = None
    preferred_text: Optional[str] = None
    experimental_notes: Optional[str] = None

    def to_dict(self) -> dict[str, Any]:
        """Export for processed JSON — printed pages only (no ``pdf_pages``)."""
        payload = asdict(self)
        payload.pop("pdf_pages", None)
        return payload


class DataSheetParser:
    """Split OCR text streams into reaction sheets and extract structured fields."""

    @staticmethod
    def sheets_from_page_texts(
        pages: list[tuple[int, str]],
        *,
        printed_offset: int = 20,
    ) -> list[DataSheet]:
        """
        ``pages`` is a list of (pdf_page, text) in order.
        A new sheet starts at each ``Reaction:`` heading.
        """
        sheets: list[DataSheet] = []
        current: Optional[DataSheet] = None
        buffer: list[str] = []

        def flush() -> None:
            nonlocal current, buffer
            if current is None:
                return
            current.raw_text = "\n".join(buffer).strip()
            DataSheetParser._enrich(current)
            sheets.append(current)
            current = None
            buffer = []

        for pdf_page, text in pages:
            printed = pdf_page - printed_offset if pdf_page > printed_offset else None
            parts = _REACTION.split(text)
            # split → [preamble, title1, body1, title2, body2, ...]
            if len(parts) == 1:
                if current is not None:
                    current.pdf_pages.append(pdf_page)
                    if printed and printed > 0:
                        current.printed_pages.append(printed)
                    buffer.append(text)
                continue
            # preamble belongs to previous sheet
            if parts[0].strip() and current is not None:
                current.pdf_pages.append(pdf_page)
                if printed and printed > 0:
                    current.printed_pages.append(printed)
                buffer.append(parts[0])
            elif parts[0].strip() and current is None:
                # Front matter on a data-sheet page — ignore for sheet list
                pass
            for i in range(1, len(parts), 2):
                flush()
                title = parts[i].strip()
                body = parts[i + 1] if i + 1 < len(parts) else ""
                rid = DataSheetParser.slugify(title)
                current = DataSheet(
                    reaction_id=rid,
                    title=title,
                    pdf_pages=[pdf_page],
                    printed_pages=[printed] if printed and printed > 0 else [],
                )
                buffer = [f"Reaction: {title}", body]
        flush()
        return sheets

    @staticmethod
    def slugify(title: str, *, max_len: int = 96) -> str:
        """Filesystem-safe id; OCR titles can be huge multi-reaction globs."""
        base = _SLUG.sub("-", title.casefold()).strip("-")
        if not base:
            return "reaction"
        if len(base) <= max_len:
            return base
        truncated = base[:max_len].rstrip("-")
        if "-" in truncated:
            truncated = truncated.rsplit("-", 1)[0]
        return truncated or base[:max_len]

    @staticmethod
    def _enrich(sheet: DataSheet) -> None:
        text = sheet.raw_text
        # Stoichiometry: first non-empty line after title that looks like a reaction
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        for ln in lines[1:8]:
            if "→" in ln or "->" in ln or "(IH>" in ln or ("C" in ln and "(" in ln):
                sheet.stoichiometry_text = ln
                break
        # Species ΔHf / S / Cp block between stoichiometry and AS° reaction thermo
        sheet.species_thermo_text = DataSheetParser._species_thermo_block(text)
        m = _DELTA.search(text)
        if m:
            sheet.delta_S = float(m.group(1))
            sheet.delta_H_kcal_mol = float(m.group(2))
            sheet.delta_Cp = float(m.group(3))
        pref = _PREFERRED_BLOCK.search(text)
        if pref:
            sheet.preferred_text = pref.group(1).strip()
            ka = _LOG_A_E.search(sheet.preferred_text)
            if ka:
                sheet.preferred_log10_A_s = float(ka.group(1))
            kk = _LOG_K.search(sheet.preferred_text)
            if kk:
                # Preferred rate law log k = logA − E/θ wins over “log A est” notes
                sheet.preferred_log10_A_s = float(kk.group(1))
                sheet.preferred_E_kcal_mol = float(kk.group(2))
        # Experimental notes after "Experimental"
        exp_idx = re.search(r"\bExperimental\b", text, re.IGNORECASE)
        if exp_idx:
            sheet.experimental_notes = text[exp_idx.end() :].strip() or None
        # Literature [n] citations anywhere on the sheet (table + Experimental)
        seen: set[int] = set()
        for cit in _CITATION.finditer(text):
            idx = int(cit.group(1))
            if idx in seen:
                continue
            seen.add(idx)
            sheet.literature_citations.append(
                LiteratureCitation(index=idx, text=cit.group(2).strip())
            )
        # Table rows anywhere on the sheet (Surya often reorders Preferred above the table)
        for row in _EXP_ROW.finditer(text):
            rem = row.group(4).strip()
            rem_l = rem.lower()
            if rem_l.startswith("conditions") or rem_l.startswith("log"):
                continue
            # Guard: E is typically 20–100 kcal/mol for these sheets
            try:
                e_val = float(row.group(2))
                a_val = float(row.group(1))
                if not (15.0 <= e_val <= 120.0 and 8.0 <= a_val <= 20.0):
                    continue
                sheet.experimental_rows.append(
                    ExperimentalArrheniusRow(
                        log10_A_s=a_val,
                        E_kcal_mol=e_val,
                        log_k=float(row.group(3)),
                        remainder=rem,
                    )
                )
            except ValueError:
                continue
        # If preferred E missing but experimental rows exist, do **not** invent —
        # leave preferred_E unset (decomposition job requires sourced preferred).

    @staticmethod
    def _species_thermo_block(text: str) -> Optional[str]:
        """Raw ΔHf / S° / Cp species columns when present (keep full OCR span)."""
        start = re.search(
            r"(?:AH|ΔH|A\s*H).{0,12}\(g\)|^\s*I\s+II\s+III",
            text,
            re.IGNORECASE | re.MULTILINE,
        )
        end = re.search(r"A\s*S\s*°?\s*[=—\-]", text, re.IGNORECASE)
        if not start:
            return None
        lo = start.start()
        hi = end.start() if end else min(len(text), lo + 800)
        if hi <= lo:
            return None
        block = text[lo:hi].strip()
        return block or None
