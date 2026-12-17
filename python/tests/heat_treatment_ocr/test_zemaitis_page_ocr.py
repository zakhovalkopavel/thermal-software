"""Zemaitis Surya command: pages come from the page map, not the whole book."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from heat_treatment_ocr.zemaitis_page_ocr import ZemaitisPageOcr


def _write_map(path: Path, pages: list[int]) -> None:
    path.write_text(json.dumps({"ocrPages": pages}) + "\n", encoding="utf-8")


def test_load_pages_sorts_and_dedupes(tmp_path: Path) -> None:
    page_map = tmp_path / "page-map.json"
    _write_map(page_map, [204, 96, 204, 195])
    assert ZemaitisPageOcr.load_pages(page_map) == [96, 195, 204]


def test_missing_map_names_the_page_command(tmp_path: Path) -> None:
    missing = tmp_path / "page-map.json"
    with pytest.raises(FileNotFoundError, match="heat-treatment-zemaitis-pages"):
        ZemaitisPageOcr.load_pages(missing)


def test_empty_or_bad_ocr_pages_are_rejected(tmp_path: Path) -> None:
    page_map = tmp_path / "page-map.json"
    page_map.write_text("{}\n", encoding="utf-8")
    with pytest.raises(ValueError, match="no ocrPages"):
        ZemaitisPageOcr.load_pages(page_map)
    _write_map(page_map, [0, 204])
    with pytest.raises(ValueError, match="not a PDF page"):
        ZemaitisPageOcr.load_pages(page_map)


def test_override_must_be_on_the_map() -> None:
    mapped = [96, 204, 205]
    assert ZemaitisPageOcr.resolve_pages(mapped, []) == mapped
    assert ZemaitisPageOcr.resolve_pages(mapped, [205, 204, 205]) == [204, 205]
    with pytest.raises(ValueError, match="not on the Zemaitis map"):
        ZemaitisPageOcr.resolve_pages(mapped, [17])


def test_command_targets_the_shared_dumper(tmp_path: Path) -> None:
    source = tmp_path / "handbook.pdf"
    report = tmp_path / "zemaitis-1986"
    cmd = ZemaitisPageOcr.command(
        python="python",
        source=source,
        report_dir=report,
        pages=[204, 205],
        dpi=300,
        force=True,
        quant="q8",
    )
    assert cmd[0] == "python"
    assert cmd[1].endswith("heat_treatment_page_ocr.py")
    assert cmd[cmd.index("--source") + 1] == str(source)
    assert cmd[cmd.index("--report-dir") + 1] == str(report)
    assert cmd[cmd.index("--source-id") + 1] == "zemaitis-1986"
    assert cmd[cmd.index("--ref") + 1] == "Zemaitis1986"
    assert cmd[cmd.index("--page") + 1] == "204"
    assert "205" in cmd
    assert "--force" in cmd
    assert cmd[cmd.index("--quant") + 1] == "q8"
    assert cmd[cmd.index("--dpi") + 1] == "300"


def test_selection_records_the_full_map_not_the_smoke_page(tmp_path: Path) -> None:
    source = tmp_path / "handbook.pdf"
    report = tmp_path / "zemaitis-1986"
    path = ZemaitisPageOcr.write_selection(report, source, [96, 204, 205])
    payload = json.loads(path.read_text(encoding="utf-8"))
    assert payload["sourceId"] == "zemaitis-1986"
    assert payload["ref"] == "Zemaitis1986"
    assert payload["pdfPages"] == [96, 204, 205]
    assert payload["images"] == []
