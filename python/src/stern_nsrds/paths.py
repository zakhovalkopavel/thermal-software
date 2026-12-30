"""Default PDF, OCR report, and processed paths for Stern NSRDS-7 / 30.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from pathlib import Path

SOURCE_7 = "7"
SOURCE_30 = "30"

_SHARED_PDF_NAMES = {
    SOURCE_7: "nbsnsrds7.pdf",
    SOURCE_30: "nbsnsrds30.pdf",
}
_TMP_PDF_NAMES = {
    SOURCE_7: "High temperature properties of inorganic salts sulfates (Stern, Weise 1966).pdf",
    SOURCE_30: "High temperature properties of inorganic salts carbonates (Stern, Weise 1969).pdf",
}
_REF_KEYS = {
    SOURCE_7: "SternNSRDS7",
    SOURCE_30: "SternNSRDS30",
}
# Internet Archive scan: printed Arabic page → PDF page offset (measured).
_PRINTED_OFFSETS = {
    SOURCE_7: 10,
    SOURCE_30: 8,
}
_PDF_PAGE_COUNTS = {
    SOURCE_7: 52,
    SOURCE_30: 44,
}


def normalize_source(source: str) -> str:
    key = str(source).strip()
    if key not in _TMP_PDF_NAMES:
        raise ValueError(f"source must be '7' or '30', got {source!r}")
    return key


def pdf_name(source: str) -> str:
    """Tmp pool filename for one Stern NSRDS scan."""
    return _TMP_PDF_NAMES[normalize_source(source)]


def shared_pdf_name(source: str) -> str:
    """Legacy shared-copy filename, if that copy is present."""
    return _SHARED_PDF_NAMES[normalize_source(source)]


def ref_key(source: str) -> str:
    return _REF_KEYS[normalize_source(source)]


def printed_to_pdf_offset(source: str) -> int:
    return _PRINTED_OFFSETS[normalize_source(source)]


def default_pdf_page_count(source: str) -> int:
    return _PDF_PAGE_COUNTS[normalize_source(source)]


def report_rel(source: str) -> Path:
    return Path("reports") / f"stern-nsrds{normalize_source(source)}"


def processed_rel(source: str) -> Path:
    return Path("shared") / "processed" / f"stern-nsrds{normalize_source(source)}"


def default_pdf_path(repo_root: Path, source: str) -> Path:
    tmp_name = pdf_name(source)
    shared_name = shared_pdf_name(source)
    slug = f"stern-nsrds{normalize_source(source)}"
    candidates = [
        repo_root / "shared" / "sources" / slug / shared_name,
        repo_root / "shared" / "sources" / slug / tmp_name,
        repo_root / "tmp" / "sources" / "chemical-kinetics" / "salt-decomposition" / tmp_name,
        Path("/app/tmp/sources") / "chemical-kinetics" / "salt-decomposition" / tmp_name,
        Path("/app/shared/sources") / slug / shared_name,
        Path("/app/shared/sources") / slug / tmp_name,
    ]
    for path in candidates:
        if path.is_file():
            return path
    return candidates[0]


def default_source_dir(repo_root: Path, source: str) -> Path:
    """Similarity group that holds the Stern NSRDS PDFs."""
    normalize_source(source)
    rel = Path("chemical-kinetics") / "salt-decomposition"
    host = repo_root / "tmp" / "sources" / rel
    if host.is_dir() or (repo_root / "tmp" / "sources").is_dir():
        return host
    mounted = Path("/app/tmp/sources") / rel
    if mounted.is_dir() or Path("/app/tmp/sources").is_dir():
        return mounted
    return host


def default_ocr_dir(repo_root: Path, source: str) -> Path:
    """Surya dumps for one Stern NSRDS scan under the salt-decomposition group."""
    return default_source_dir(repo_root, source) / "OCR" / f"nsrds-{normalize_source(source)}"


def default_report_dir(repo_root: Path, source: str) -> Path:
    rel = report_rel(source)
    if (repo_root / "reports").is_dir() and not (repo_root / "tmp" / "reports" / "python").is_dir():
        return repo_root / rel
    return repo_root / "tmp" / "reports" / "python" / f"stern-nsrds{normalize_source(source)}"


def default_processed_dir(repo_root: Path, source: str) -> Path:
    rel = processed_rel(source)
    if (repo_root / "shared" / "processed").is_dir():
        return repo_root / rel
    return Path("/app") / rel
