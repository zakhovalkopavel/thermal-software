"""One file per compound for a solution source."""

from __future__ import annotations

import json
from pathlib import Path

from heat_treatment_data.solution_compound_files import SolutionCompoundFiles


def test_groups_correlations_into_one_file_per_solute(tmp_path: Path) -> None:
    docs = [
        {"id": "b", "solute": "NaCl", "property": "bromleyB"},
        {"id": "a", "solute": "NaCl", "property": "pitzerBeta"},
        {"id": "c", "solute": "Ca(NO3)2", "property": "pitzerBeta"},
    ]
    (tmp_path / "stale.json").write_text("{}\n", encoding="utf-8")
    count = SolutionCompoundFiles.write(tmp_path, docs, "Zemaitis1986")
    assert count == 2
    assert not (tmp_path / "stale.json").exists()
    nitrate = tmp_path / "Ca(NO3)2.json"
    assert nitrate.is_file()
    nacl = json.loads((tmp_path / "NaCl.json").read_text(encoding="utf-8"))
    assert nacl["format"]["id"] == "solution-compound"
    assert nacl["solute"] == "NaCl"
    assert nacl["source"] == "Zemaitis1986"
    assert [row["property"] for row in nacl["correlations"]] == ["bromleyB", "pitzerBeta"]


def test_index_entries_are_relative_to_heat_treatment(tmp_path: Path) -> None:
    SolutionCompoundFiles.write(
        tmp_path,
        [{"id": "a", "solute": "Ca(NO3)2", "property": "pitzerBeta"}],
        "Zemaitis1986",
    )
    entries = SolutionCompoundFiles.index_entries(tmp_path, "zemaitis1986")
    row = entries["zemaitis1986/Ca(NO3)2"]
    assert row["path"] == "../solution/zemaitis1986/Ca(NO3)2.json"
    assert row["kind"] == "solution-compound"
    assert row["label"] == "Zemaitis1986 Ca(NO3)2 (1 correlation)"
