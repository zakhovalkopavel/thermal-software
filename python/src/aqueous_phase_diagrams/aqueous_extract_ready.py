"""Prepare a water-salt draft for extract, and run every draft that is still pending.

A missing binary config is written from the crop frame and the printed
axis labels. An empty liquidus list is then seeded from the printed
strokes. A config that already has liquidus branches stays as it is.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.aqueous_axis_repair import AqueousAxisRepair
from aqueous_phase_diagrams.aqueous_config_writer import AqueousConfigWriter
from aqueous_phase_diagrams.aqueous_curve_seeder import AqueousCurveSeeder
from aqueous_phase_diagrams.pending_extract import ExtractOne, PendingExtract


class AqueousExtractReady:
    """Write a missing handbook config, then extract pending drafts."""

    def __init__(
        self,
        *,
        crop_dir: Path,
        work_dir: Path,
        dataset_dir: Path,
        index_path: Path | None = None,
    ) -> None:
        self._crops = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir
        self._index = index_path or work_dir.parent / "a3-solubility-handbook" / "figure-index.json"

    def ensure(self, system_id: str) -> None:
        """Write a missing config, then seed curves when the liquidus list is empty."""
        self._writer().ensure(system_id)
        AqueousAxisRepair(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
            formulas=self._formulas(),
        ).ensure(system_id)
        AqueousCurveSeeder(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
        ).ensure(system_id)

    def run_pending(self, extract: ExtractOne) -> dict[str, Any]:
        """Extract every candidate that still has no liquidus points or axes."""
        return PendingExtract(
            work_dir=self._work,
            dataset_dir=self._dataset,
            extract=extract,
            ensure_config=self.ensure,
        ).run()

    def _writer(self) -> AqueousConfigWriter:
        return AqueousConfigWriter(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
            formulas=self._formulas(),
        )

    def _formulas(self) -> list[str]:
        if not self._index.is_file():
            return []
        index = json.loads(self._index.read_text(encoding="utf-8"))
        formulas = [str(item["formula"]) for item in index.get("systems") or []]
        formulas += [
            str(item["formula"])
            for item in index.get("figures") or []
            if item.get("formula")
        ]
        return formulas
