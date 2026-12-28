"""Default PDF, OCR report, and processed dataset paths for NSRDS-NBS 21.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

from pathlib import Path

NSRDS21_PDF_NAME = (
    "Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf"
)
NSRDS21_SHARED_PDF_NAME = "nbsnsrds21.pdf"
NSRDS21_REPORT_REL = Path("reports") / "nsrds21"
NSRDS21_PROCESSED_REL = Path("shared") / "processed" / "nsrds21"
_SOURCE_REL = Path("chemical-kinetics") / "gas-phase-reactions"
_OCR_REL = _SOURCE_REL / "OCR" / "nsrds-21"


def default_pdf_path(repo_root: Path) -> Path:
    """Prefer shared/sources/nsrds21/, then tmp/sources/chemical-kinetics/gas-phase-reactions/."""
    candidates = [
        repo_root / "shared" / "sources" / "nsrds21" / NSRDS21_SHARED_PDF_NAME,
        repo_root / "shared" / "sources" / "nsrds21" / NSRDS21_PDF_NAME,
        repo_root / "tmp" / "sources" / _SOURCE_REL / NSRDS21_PDF_NAME,
        Path("/app/tmp/sources") / _SOURCE_REL / NSRDS21_PDF_NAME,
        Path("/app/shared/sources/nsrds21") / NSRDS21_SHARED_PDF_NAME,
        Path("/app/shared/sources/nsrds21") / NSRDS21_PDF_NAME,
    ]
    for path in candidates:
        if path.is_file():
            return path
    return candidates[0]


def default_source_dir(repo_root: Path) -> Path:
    """Similarity group that holds the PDF."""
    host = repo_root / "tmp" / "sources" / _SOURCE_REL
    if host.is_dir() or (repo_root / "tmp" / "sources").is_dir():
        return host
    mounted = Path("/app/tmp/sources") / _SOURCE_REL
    if mounted.is_dir() or Path("/app/tmp/sources").is_dir():
        return mounted
    return host


def default_ocr_dir(repo_root: Path) -> Path:
    """Surya dumps for NSRDS-21 under the gas-phase-reactions group."""
    host = repo_root / "tmp" / "sources" / _OCR_REL
    if host.is_dir() or (repo_root / "tmp" / "sources").is_dir():
        return host
    mounted = Path("/app/tmp/sources") / _OCR_REL
    if mounted.is_dir() or Path("/app/tmp/sources").is_dir():
        return mounted
    return host


def default_report_dir(repo_root: Path) -> Path:
    """Build reports and page selections under the python reports mount."""
    if (repo_root / "reports").is_dir() and not (repo_root / "tmp" / "reports" / "python").is_dir():
        return repo_root / NSRDS21_REPORT_REL
    return repo_root / "tmp" / "reports" / "python" / "nsrds21"


def default_processed_dir(repo_root: Path) -> Path:
    """Full kinetic dataset + Arrhenius subset for compound-data."""
    if (repo_root / "shared" / "processed").is_dir():
        return repo_root / NSRDS21_PROCESSED_REL
    return Path("/app") / NSRDS21_PROCESSED_REL
