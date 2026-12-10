"""Unit tests for page_ocr.page_dump (no real OCR engine)."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import numpy as np
import pytest

from page_ocr.page_dump import dump_pages, dump_pdftotext, ensure_renderable


def test_ensure_renderable_passthrough_pdf(tmp_path: Path) -> None:
    pdf = tmp_path / "doc.pdf"
    pdf.write_bytes(b"%PDF")
    out, cleanup = ensure_renderable(pdf)
    assert out == pdf
    assert cleanup is None


def test_ensure_renderable_extensionless_copies_pdf(tmp_path: Path) -> None:
    src = tmp_path / "extensionless"
    src.write_bytes(b"%PDF-1.4")
    out, cleanup = ensure_renderable(src)
    try:
        assert out.suffix.lower() == ".pdf"
        assert out.is_file()
        assert cleanup is not None
    finally:
        if cleanup is not None:
            import shutil

            shutil.rmtree(cleanup, ignore_errors=True)


def test_dump_pdftotext_best_effort_writes_placeholder(tmp_path: Path) -> None:
    out = tmp_path / "layer.txt"
    dump_pdftotext(tmp_path / "missing.pdf", 1, out, best_effort=True)
    assert out.is_file()
    assert "pdftotext unavailable" in out.read_text(encoding="utf-8")


def test_dump_pages_rejects_empty_pages(tmp_path: Path) -> None:
    pdf = tmp_path / "doc.pdf"
    pdf.write_bytes(b"%PDF")
    with pytest.raises(ValueError, match="non-empty"):
        dump_pages(source=pdf, report_dir=tmp_path / "r", pages=[])


@patch("page_ocr.page_dump.dump_pdftotext")
@patch("page_ocr.page_dump.ocr_page_image", return_value=["line-a", "line-b"])
@patch("page_ocr.page_dump.render_page")
@patch("page_ocr.page_dump.prepare_local_predictor", return_value=MagicMock())
@patch(
    "page_ocr.page_dump.load_ocr_config",
    return_value=SimpleNamespace(backend="local", engine="surya", quant="q8"),
)
def test_dump_pages_writes_text_raw_and_summary(
    _cfg: MagicMock,
    _prep: MagicMock,
    render_page: MagicMock,
    ocr_page_image: MagicMock,
    dump_pdftotext_mock: MagicMock,
    tmp_path: Path,
) -> None:
    pdf = tmp_path / "doc.pdf"
    pdf.write_bytes(b"%PDF")
    report = tmp_path / "report"
    render_page.return_value = np.zeros((8, 8), dtype=np.uint8)

    summary = dump_pages(
        source=pdf,
        report_dir=report,
        pages=[3],
        dpi=150,
        summary_extra={"sourceId": "job-x"},
    )

    text = report / "ocr" / "page-0003.txt"
    raw = report / "ocr" / "page-0003.ocr.json"
    assert text.read_text(encoding="utf-8") == "line-a\nline-b\n"
    assert summary["sourceId"] == "job-x"
    assert summary["pages"][0]["pdfPage"] == 3
    assert summary["pages"][0]["skipped"] is False
    assert summary["pages"][0]["lines"] == 2
    assert (report / "ocr" / "summary.json").is_file()
    ocr_page_image.assert_called_once()
    dump_pdftotext_mock.assert_called_once()
    assert raw == Path(summary["pages"][0]["raw"])


@patch("page_ocr.page_dump.ocr_page_image")
@patch("page_ocr.page_dump.render_page")
@patch(
    "page_ocr.page_dump.load_ocr_config",
    return_value=SimpleNamespace(backend="modal", engine="surya", quant="q8"),
)
def test_dump_pages_skips_existing_unless_force(
    _cfg: MagicMock,
    render_page: MagicMock,
    ocr_page_image: MagicMock,
    tmp_path: Path,
) -> None:
    pdf = tmp_path / "doc.pdf"
    pdf.write_bytes(b"%PDF")
    report = tmp_path / "report"
    ocr_dir = report / "ocr"
    ocr_dir.mkdir(parents=True)
    (ocr_dir / "page-0001.txt").write_text("already\n", encoding="utf-8")

    summary = dump_pages(
        source=pdf,
        report_dir=report,
        pages=[1],
        write_pdftotext=False,
    )
    assert summary["pages"][0]["skipped"] is True
    render_page.assert_not_called()
    ocr_page_image.assert_not_called()
