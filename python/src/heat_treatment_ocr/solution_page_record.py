"""
heat_treatment_ocr.solution_page_record — one oriented handbook page.

Tesseract decides which page is scanned. The record does not store a
coefficient or a measurement.

Refs:
  docs/scripts/OCR_POLICY.md
  docs/DATASET_ORGANIZATION.md
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SolutionPageRecord:
    """One PDF page after Tesseract orientation."""

    source_id: str
    pdf_page: int
    step: str | None
    role: str
    topic: str
    reason: str

    def to_dict(self) -> dict[str, object]:
        return {
            "sourceId": self.source_id,
            "pdfPage": self.pdf_page,
            "step": self.step,
            "role": self.role,
            "topic": self.topic,
            "reason": self.reason,
        }
