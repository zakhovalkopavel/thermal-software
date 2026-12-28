"""heat_treatment_ocr.ocr_job — OcrJob dataclass shared by the OCR job catalogs."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class OcrJob:
    """One source file (or ordered image set) → OCR report directory."""

    job_id: str
    pick_list: str
    ref: str
    source_rel: str
    pages: tuple[int, ...]
    note: str = ""
    # Extra raster pages for multi-image scans (relative to tmp/sources).
    image_rels: tuple[str, ...] = ()
    skip_reason: str = ""
