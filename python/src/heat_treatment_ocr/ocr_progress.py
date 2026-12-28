"""heat_treatment_ocr.ocr_progress — Which catalogued pages still need a page-ocr dump."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_ocr.ocr_job import OcrJob


def expected_pages(job: OcrJob) -> tuple[int, ...]:
    """Page numbers the job writes; image sets are numbered from 1."""
    if job.image_rels:
        return tuple(range(1, len(job.image_rels) + 1))
    return job.pages


def missing_pages(job: OcrJob, ocr_dir: Path) -> list[int]:
    """Expected pages without ``page-NNNN.txt``.

    ``page-NNNN.pdftotext.txt`` sidecars do not count as OCR dumps.
    """
    return [p for p in expected_pages(job) if not (ocr_dir / f"page-{p:04d}.txt").is_file()]
