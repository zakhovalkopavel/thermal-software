"""Orchestrate the solution-data dataset build.

Refs:
  [86] ConcentrativePropertiesHandbook
  [92] Conde2014
  [97] Zemaitis1986
"""

from __future__ import annotations

import shutil
from pathlib import Path
from typing import Any

from solution_data.compound_data_link import CompoundDataLink
from solution_data.compound_data_water_merge import CompoundDataWaterMerge
from solution_data.compound_ingest import CompoundIngest
from solution_data.json_io import JsonIo
from solution_data.model_ingest import ModelIngest
from solution_data.paths import SolutionDataPaths


class SolutionDataBuild:
    """Clear and rebuild shared/processed/solution-data, then link compound-data."""

    @staticmethod
    def run(root: Path | None = None, *, link_compound_data: bool = True) -> dict[str, Any]:
        base = root or SolutionDataPaths.repo_root()
        solution_dir = SolutionDataPaths.solution_dir(base)
        heat_treatment_dir = SolutionDataPaths.heat_treatment_dir(base)
        out = SolutionDataPaths.output_dir(base)
        compounds_dir = SolutionDataPaths.compounds_dir(base)
        models_dir = SolutionDataPaths.models_dir(base)
        report_dir = SolutionDataPaths.report_dir(base)

        if out.exists():
            shutil.rmtree(out)
        compounds_dir.mkdir(parents=True, exist_ok=True)
        models_dir.mkdir(parents=True, exist_ok=True)
        report_dir.mkdir(parents=True, exist_ok=True)

        approximations = ModelIngest.run(solution_dir, models_dir)
        compound_ids = CompoundIngest.run(
            solution_dir,
            heat_treatment_dir,
            compounds_dir,
            approximations,
        )
        compound_id_set = set(compound_ids)

        model_entries: dict[str, dict[str, str]] = {}
        for property_kebab, model_name in ModelIngest.written_models():
            key = f"{property_kebab}/{model_name}"
            model_entries[key] = {
                "path": f"models/{property_kebab}/{model_name}.json",
                "property": property_kebab,
                "model": model_name,
            }

        compound_entries = {
            compound_id: {
                "path": f"compounds/{compound_id}.json",
                "solute": compound_id,
            }
            for compound_id in compound_ids
            if (compounds_dir / f"{compound_id}.json").is_file()
        }

        index = {
            "format": {"id": "solution-data-index", "version": 1},
            "compounds": {"entries": compound_entries},
            "models": {"entries": model_entries},
        }
        JsonIo.dump(out / "index.json", index)

        link_report: dict[str, Any] = {
            "linked": [],
            "skippedValid": [],
            "replacedInvalid": [],
            "filesTouched": 0,
        }
        water_report: dict[str, Any] = {"status": "skipped"}
        if link_compound_data:
            compound_data_dir = SolutionDataPaths.compound_data_dir(base)
            link_report = CompoundDataLink.run(
                compound_data_dir,
                compounds_dir,
                compound_id_set,
            )
            water_report = CompoundDataWaterMerge.run(compound_data_dir, solution_dir)

        summary: dict[str, Any] = {
            "output": str(out.relative_to(base)) if out.is_relative_to(base) else str(out),
            "counts": {
                "compounds": len(compound_entries),
                "models": len(model_entries),
                "approximationProperties": sum(
                    len(props) for props in approximations.values()
                ),
            },
            "compoundData": {
                "linked": len(link_report["linked"]),
                "skippedValid": len(link_report["skippedValid"]),
                "replacedInvalid": len(link_report["replacedInvalid"]),
                "filesTouched": link_report["filesTouched"],
                "laliberteWater": water_report,
            },
        }
        JsonIo.dump(report_dir / "build-summary.json", summary)
        JsonIo.dump(report_dir / "compound-data-link.json", link_report)
        JsonIo.dump(report_dir / "compound-data-water-merge.json", water_report)
        return summary
