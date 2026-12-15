"""Prepare a water-salt draft for extract, and run every draft that is still pending.

Analyze keeps the printed crop and rebuilds the binary config, axes, and
curve seeds from that crop before extract runs.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.aqueous_config_writer import AqueousConfigWriter
from aqueous_phase_diagrams.aqueous_curve_seeder import AqueousCurveSeeder
from aqueous_phase_diagrams.handbook_system_stem import HandbookSystemStem
from aqueous_phase_diagrams.pending_extract import ExtractOne, PendingExtract


class AqueousExtractReady:
    """Rebuild handbook config and seeds from the crop, then extract."""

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
        """Rebuild config and seeds from the crop, then clear prior extract output."""
        system_id = self._stem(system_id)
        self._writer().rewrite(system_id)
        AqueousCurveSeeder(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
        ).ensure(system_id)
        self._reset_draft(system_id)

    def run_pending(self, extract: ExtractOne) -> dict[str, Any]:
        """Extract every candidate that still has no liquidus points or axes."""
        return PendingExtract(
            work_dir=self._work,
            dataset_dir=self._dataset,
            extract=extract,
            ensure_config=self.ensure,
        ).run()

    def _reset_draft(self, system_id: str) -> None:
        """Drop prior curves so extract starts from the rebuilt seeds only."""
        path = self._work / "candidates" / f"{system_id}.json"
        if path.is_file():
            data = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(data, dict):
                raise ValueError(f"{system_id}: crop draft is not an object")
            data["liquidus"] = []
            data["invariantPoints"] = []
            data.pop("digitization", None)
            path.write_text(
                json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
        overlay = self._work / "overlays" / f"{system_id}.png"
        if overlay.is_file():
            overlay.unlink()

    def _writer(self) -> AqueousConfigWriter:
        return AqueousConfigWriter(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
            formulas=self._formulas(),
        )

    def _stem(self, system_id: str) -> str:
        return HandbookSystemStem().resolve(
            system_id,
            work_dir=self._work,
            dataset_dir=self._dataset,
            crop_dir=self._crops,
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
