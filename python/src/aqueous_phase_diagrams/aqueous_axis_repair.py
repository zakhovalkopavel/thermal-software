"""Rewrite a water-salt temperature scale when the stored ticks are uneven.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.aqueous_config_writer import AqueousConfigWriter
from aqueous_phase_diagrams.handbook_system_stem import HandbookSystemStem


class AqueousAxisRepair:
    """Replace stored axes with the scale read from the crop."""

    def __init__(
        self,
        *,
        crop_dir: Path,
        work_dir: Path,
        dataset_dir: Path,
        formulas: list[str] | None = None,
    ) -> None:
        self._crops = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir
        self._formulas = list(formulas or [])

    def ensure(self, system_id: str) -> bool:
        """Rewrite axes when the crop scale differs. Return True when the file changed."""
        system_id = self._stem(system_id)
        path = self._config(system_id)
        if not path.is_file():
            return False
        current = json.loads(path.read_text(encoding="utf-8"))
        built = AqueousConfigWriter(
            crop_dir=self._crops,
            work_dir=self._work,
            dataset_dir=self._dataset,
            formulas=self._formulas,
        ).build(system_id)
        if self._same(current.get("axes"), built.get("axes")):
            return False
        current["axes"] = built["axes"]
        if built.get("frameSearchBox"):
            current["frameSearchBox"] = built["frameSearchBox"]
        path.write_text(json.dumps(current, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return True

    def _same(self, left: Any, right: Any) -> bool:
        if not isinstance(left, dict) or not isinstance(right, dict):
            return False
        return self._axis(left.get("y")) == self._axis(right.get("y")) and self._axis(
            left.get("x")
        ) == self._axis(right.get("x"))

    @staticmethod
    def _axis(axis: Any) -> tuple[tuple[float, ...], tuple[float, ...]] | None:
        if not isinstance(axis, dict):
            return None
        ticks = tuple(round(float(value), 3) for value in axis.get("ticks") or [])
        pixels = tuple(round(float(value), 2) for value in axis.get("tickPixels") or [])
        return ticks, pixels

    def _stem(self, system_id: str) -> str:
        return HandbookSystemStem().resolve(
            system_id,
            work_dir=self._work,
            dataset_dir=self._dataset,
            crop_dir=self._crops,
        )

    def _config(self, system_id: str) -> Path:
        return self._dataset / "configs" / f"{system_id}.config.json"
