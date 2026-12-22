"""Default PDF and report paths for USGS Bulletin 2131 OCR.

Refs:
  [60] RobieHemingway1995
"""

from __future__ import annotations

from pathlib import Path

USGS_2131_PDF_NAME = (
    "USGS Bulletin 2131 Thermodynamic properties of minerals "
    "(Robie Hemingway 1995).pdf"
)
USGS_2131_REPORT_REL = Path("reports") / "usgs-bulletin-2131"
USGS_2131_TMP_PDF_NAME = "Thermodynamic properties of minerals (Robie, Hemingway 1995).pdf"


def default_source_dir(repo_root: Path) -> Path:
    """Similarity group that holds the bulletin PDF."""
    rel = Path("thermodynamic") / "mineral-tables"
    host = repo_root / "tmp" / "sources" / rel
    if host.is_dir() or (repo_root / "tmp" / "sources").is_dir():
        return host
    mounted = Path("/app/tmp/sources") / rel
    if mounted.is_dir() or Path("/app/tmp/sources").is_dir():
        return mounted
    return host


def default_ocr_dir(repo_root: Path) -> Path:
    """Surya dumps for USGS 2131 under the mineral-tables group."""
    return default_source_dir(repo_root) / "OCR" / "usgs-bulletin-2131"


def default_pdf_path(repo_root: Path) -> Path:
    """Bulletin PDF under shared sources, then the tmp source folder."""
    shared = (
        repo_root
        / "shared"
        / "sources"
        / "compound-data"
        / USGS_2131_PDF_NAME
    )
    if shared.is_file():
        return shared
    tmp_pdf = default_source_dir(repo_root) / USGS_2131_TMP_PDF_NAME
    if tmp_pdf.is_file():
        return tmp_pdf
    return shared


def default_report_dir(repo_root: Path) -> Path:
    """Page selections and build reports under the python reports mount."""
    if (repo_root / "reports").is_dir() and not (repo_root / "tmp" / "reports" / "python").is_dir():
        # Inside the python container: /app/reports → tmp/reports/python
        return repo_root / USGS_2131_REPORT_REL
    return repo_root / "tmp" / "reports" / "python" / "usgs-bulletin-2131"
