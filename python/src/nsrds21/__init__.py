"""NSRDS-NBS 21 (Benson & O’Neal) OCR and full kinetic dataset staging.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from nsrds21.chapter_toc import chapters
from nsrds21.page_selections import default_page_selections
from nsrds21.paths import default_pdf_path, default_processed_dir, default_report_dir

__all__ = [
    "default_pdf_path",
    "default_report_dir",
    "default_processed_dir",
    "default_page_selections",
    "chapters",
]
