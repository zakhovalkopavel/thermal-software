"""Default PDF, OCR report, and processed dataset paths for NSRDS-NBS 21.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from pathlib import Path

NSRDS21_PDF_NAME = "nbsnsrds21.pdf"
NSRDS21_REPORT_REL = Path("reports") / "nsrds21"
NSRDS21_PROCESSED_REL = Path("shared") / "processed" / "nsrds21"


def default_pdf_path(repo_root: Path) -> Path:
    """Prefer shared/sources/nsrds21/, then tmp/sources/ (host or mounted)."""
    candidates = [
        repo_root / "shared" / "sources" / "nsrds21" / NSRDS21_PDF_NAME,
        repo_root / "tmp" / "sources" / NSRDS21_PDF_NAME,
        Path("/app/tmp/sources") / NSRDS21_PDF_NAME,
        Path("/app/shared/sources/nsrds21") / NSRDS21_PDF_NAME,
    ]
    for path in candidates:
        if path.is_file():
            return path
    return candidates[0]


def default_report_dir(repo_root: Path) -> Path:
    """OCR dumps under the python reports mount."""
    if (repo_root / "reports").is_dir() and not (repo_root / "tmp").is_dir():
        return repo_root / NSRDS21_REPORT_REL
    return repo_root / "tmp" / "reports" / "python" / "nsrds21"


def default_processed_dir(repo_root: Path) -> Path:
    """Full kinetic dataset + Arrhenius subset for compound-data."""
    if (repo_root / "shared" / "processed").is_dir():
        return repo_root / NSRDS21_PROCESSED_REL
    return Path("/app") / NSRDS21_PROCESSED_REL
