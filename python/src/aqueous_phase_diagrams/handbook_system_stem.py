"""Resolve a water-salt file stem, including the old ``h2o-licl`` id.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from aqueous_phase_diagrams.utils.handbook_system_id import handbook_system_id

_NON_ALNUM = re.compile(r"[^A-Za-z0-9]")


class HandbookSystemStem:
    """Map a requested system id onto the salt-first file stem."""

    def resolve(
        self,
        requested: str,
        *,
        work_dir: Path,
        dataset_dir: Path,
        crop_dir: Path | None = None,
    ) -> str:
        text = requested.strip()
        if not text:
            raise ValueError("system id is empty")
        stems = self._stems(work_dir, dataset_dir, crop_dir)
        if text in stems:
            return text
        needle = text.lower()
        for stem in stems:
            if stem.lower() == needle:
                return stem
        legacy = self._legacy(text)
        if legacy is not None:
            for stem, formula in self._formulas(work_dir, dataset_dir).items():
                if self._slug(formula) == legacy:
                    return stem
        return text

    def _stems(self, work_dir: Path, dataset_dir: Path, crop_dir: Path | None) -> list[str]:
        found: set[str] = set()
        for root, pattern in (
            (work_dir / "candidates", "*.json"),
            (dataset_dir / "systems", "*.json"),
            (dataset_dir / "configs", "*.config.json"),
        ):
            if not root.is_dir():
                continue
            for path in root.glob(pattern):
                found.add(path.name.split(".")[0])
        if crop_dir is not None and crop_dir.is_dir():
            for path in crop_dir.glob("*.png"):
                found.add(path.stem)
        return sorted(found)

    def _formulas(self, work_dir: Path, dataset_dir: Path) -> dict[str, str]:
        found: dict[str, str] = {}
        for root in (work_dir / "candidates", dataset_dir / "systems", dataset_dir / "configs"):
            if not root.is_dir():
                continue
            for path in root.glob("*.json"):
                try:
                    data = json.loads(path.read_text(encoding="utf-8"))
                except (OSError, json.JSONDecodeError):
                    continue
                components = data.get("components") if isinstance(data, dict) else None
                if isinstance(components, list) and len(components) == 2:
                    found[path.name.split(".")[0]] = str(components[1])
        return found

    @staticmethod
    def _legacy(requested: str) -> str | None:
        text = requested.strip().lower()
        if not text.startswith("h2o-"):
            return None
        return text[4:]

    @staticmethod
    def _slug(formula: str) -> str:
        return _NON_ALNUM.sub("", formula).lower()

    def canonical_formula(self, formula: str) -> str:
        return handbook_system_id(formula)
