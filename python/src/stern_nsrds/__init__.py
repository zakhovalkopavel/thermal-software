"""Stern NSRDS-NBS 7 / 30 OCR and salt equilibrium dataset staging.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.paths import (
    SOURCE_7,
    SOURCE_30,
    default_pdf_path,
    default_processed_dir,
    default_report_dir,
)
from stern_nsrds.page_selections import default_page_selections

__all__ = [
    "SOURCE_7",
    "SOURCE_30",
    "default_pdf_path",
    "default_report_dir",
    "default_processed_dir",
    "default_page_selections",
]
