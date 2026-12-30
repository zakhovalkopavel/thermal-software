"""Tests for the htc-data build on the stored sources."""

from __future__ import annotations

import json

import pytest

from htc_data.builder import HtcDataBuilder
from htc_data.paths import HtcDataPaths


@pytest.fixture(scope="module")
def documents() -> dict:
    return HtcDataBuilder(HtcDataPaths.default()).build()


def test_every_stored_point_is_used_or_listed(documents: dict) -> None:
    paths = HtcDataPaths.default()
    stored = sum(
        HtcDataBuilder.count(table)
        for file in paths.source.glob("*/*.json")
        for table in json.loads(file.read_text(encoding="utf-8")).get("tables", [])
    )
    used = sum(fluid["points"] for fluid in documents["index.json"]["fluids"].values())
    listed = sum(item["points"] for item in documents["unresolved.json"]["tables"])
    assert used + listed == stored


def test_set_ids_are_unique(documents: dict) -> None:
    ids = [item["id"] for path, doc in documents.items() if path.startswith("fluids/") for item in doc["sets"]]
    assert len(ids) == len(set(ids))


def test_price_fletcher_flux_uses_wall_minus_bath(documents: dict) -> None:
    sets = documents["fluids/water.json"]["sets"]
    plate = next(item for item in sets if item["origin"]["table"].startswith("priceFletcher1980"))
    point = plate["points"][-1]
    assert point["heatFlux_W_m2"] == pytest.approx(
        point["alpha_W_m2K"] * (point["wallTemperatureK"] - 293.15), rel=1e-4
    )


def test_hesse_is_split_by_pressure(documents: dict) -> None:
    sets = documents["fluids/dichlorodifluoromethane.json"]["sets"]
    assert sorted(item["conditions"]["pressurePa"] for item in sets) == [7e5, 14e5, 30e5]


def test_printed_range_keeps_its_ends(documents: dict) -> None:
    sets = documents["fluids/water.json"]["sets"]
    sphere = next(item for item in sets if item["origin"]["table"] == "dhirPurohit1978/printed#table1")
    assert sphere["points"][0]["wallSuperheatK"] == 109
    assert sphere["points"][0]["wallSuperheatKRange"] == [107, 111]


def test_nitrogen_figure_has_walls_and_a_nitrogen_superheat(documents: dict) -> None:
    sets = [
        item for item in documents["fluids/nitrogen.json"]["sets"]
        if item["origin"]["table"] == "tolubinsky1980/figure-reads#fig68"
    ]
    assert [item["conditions"]["wall"] for item in sets] == ["copper", "brass", "bronze", "stainless steel"]
    assert all(2 < point["wallSuperheatK"] < 16 for item in sets for point in item["points"])


def test_kutateladze_figure_is_stored_in_si(documents: dict) -> None:
    sets = [
        item for item in documents["fluids/water.json"]["sets"]
        if item["origin"]["table"] == "kutateladze1979/figure-reads#fig2110"
    ]
    assert len(sets) == 7
    assert sum(len(item["points"]) for item in sets) == 63
    for item in sets:
        for point in item["points"]:
            assert point["wallSuperheatK"] == pytest.approx(point["heatFlux_W_m2"] / point["alpha_W_m2K"], rel=1e-4)


def test_every_curve_point_has_superheat_flux_and_htc(documents: dict) -> None:
    for path, doc in documents.items():
        if not path.startswith("fluids/"):
            continue
        for item in doc["sets"]:
            if item["kind"] == "boiling-curve":
                for point in item["points"]:
                    assert {"wallSuperheatK", "heatFlux_W_m2", "alpha_W_m2K"} <= set(point), item["id"]


def test_stored_output_matches_the_sources(documents: dict) -> None:
    output = HtcDataPaths.default().output
    for path, doc in documents.items():
        assert (output / path).read_text(encoding="utf-8") == HtcDataBuilder.dump(doc), path
