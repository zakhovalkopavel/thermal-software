"""Default PDF, OCR report, and processed paths for Stern NSRDS-7 / 30.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

from pathlib import Path

SOURCE_7 = "7"
SOURCE_30 = "30"

_PDF_NAMES = {
    SOURCE_7: "nbsnsrds7.pdf",
    SOURCE_30: "nbsnsrds30.pdf",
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
    if key not in _PDF_NAMES:
        raise ValueError(f"source must be '7' or '30', got {source!r}")
    return key


def pdf_name(source: str) -> str:
    return _PDF_NAMES[normalize_source(source)]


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
    name = pdf_name(source)
    slug = f"stern-nsrds{normalize_source(source)}"
    candidates = [
        repo_root / "shared" / "sources" / slug / name,
        repo_root / "tmp" / "sources" / name,
        Path("/app/tmp/sources") / name,
        Path("/app/shared/sources") / slug / name,
    ]
    for path in candidates:
        if path.is_file():
            return path
    return candidates[0]


def default_report_dir(repo_root: Path, source: str) -> Path:
    rel = report_rel(source)
    if (repo_root / "reports").is_dir() and not (repo_root / "tmp").is_dir():
        return repo_root / rel
    return repo_root / "tmp" / "reports" / "python" / f"stern-nsrds{normalize_source(source)}"


def default_processed_dir(repo_root: Path, source: str) -> Path:
    rel = processed_rel(source)
    if (repo_root / "shared" / "processed").is_dir():
        return repo_root / rel
    return Path("/app") / rel
