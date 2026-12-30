"""Every figure read must have a page on the Figures screen."""

from __future__ import annotations

import json

import pytest

from htc_data.paths import HtcDataPaths

FILES = sorted(HtcDataPaths.default().source.glob("*/figure-reads.json"))


@pytest.mark.parametrize("path", FILES, ids=lambda path: path.parent.name)
def test_every_figure_read_has_a_page(path):
    """The stored page settings name the page image and every stored series."""
    for table in json.loads(path.read_text(encoding="utf-8"))["tables"]:
        config_path = path.parent / "pages" / f"{path.parent.name}-{table['id']}.config.json"
        assert config_path.is_file(), f"no page for {path.parent.name} {table['id']}"
        config = json.loads(config_path.read_text(encoding="utf-8"))
        assert config["pageImage"].endswith(".png")
        assert {str(item["id"]) for item in table["series"]} <= {str(item["id"]) for item in config["series"]}
