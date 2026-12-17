"""
heat_treatment_ocr.zemaitis_page_record — one classified handbook page.

Orientation record only. Coefficient values are not stored.

Refs:
  docs/scripts/OCR_POLICY.md
  Zemaitis, Clark, Rafal, Scrivner, Handbook of Aqueous Electrolyte
  Thermodynamics, AIChE/DIPPR, Wiley, 1986. RefKey registration waits
  until a coefficient dataset is promoted.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ZemaitisPageRecord:
    """One PDF page after pdftotext orientation."""

    pdf_page: int
    printed_page: int | None
    role: str
    method: str | None
    appendix: str | None
    equation_numbers: tuple[str, ...]
    cited_equations: tuple[str, ...]
    table_captions: tuple[str, ...]
    decimal_count: int
