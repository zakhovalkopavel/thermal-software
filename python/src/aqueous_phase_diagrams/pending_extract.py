"""Select water-salt drafts that still have no extracted curves.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Callable

ExtractOne = Callable[[str], int]
EnsureConfig = Callable[[str], None]


class PendingExtract:
    """Run extract for every candidate that has no liquidus points yet."""

    def __init__(
        self,
        *,
        work_dir: Path,
        dataset_dir: Path,
        extract: ExtractOne,
        ensure_config: EnsureConfig | None = None,
    ) -> None:
        self._work = work_dir
        self._dataset = dataset_dir
        self._extract = extract
        self._ensure = ensure_config

    def pending(self) -> list[str]:
        """System ids whose candidate still has no curves."""
        found: list[str] = []
        root = self._work / "candidates"
        if not root.is_dir():
            return found
        for path in sorted(root.glob("*.json")):
            if self._analyzed(path.stem):
                continue
            found.append(path.stem)
        return found

    def run(self) -> dict[str, Any]:
        pending = self.pending()
        extracted: list[str] = []
        missing_config: list[str] = []
        failed: list[str] = []
        for system_id in pending:
            if not self._config(system_id).is_file():
                if self._ensure is None:
                    missing_config.append(system_id)
                    print(f"[extract-batch] {system_id}: no config", flush=True)
                    continue
                try:
                    self._ensure(system_id)
                except Exception as exc:
                    failed.append(system_id)
                    print(f"[extract-batch] {system_id}: config {exc}", flush=True)
                    continue
                if not self._config(system_id).is_file():
                    missing_config.append(system_id)
                    print(f"[extract-batch] {system_id}: no config", flush=True)
                    continue
            print(f"[extract-batch] {system_id}", flush=True)
            code = self._extract(system_id)
            if code == 0:
                extracted.append(system_id)
            else:
                failed.append(system_id)
        return {
            "pending": len(pending),
            "extracted": extracted,
            "missingConfig": missing_config,
            "failed": failed,
        }

    def _analyzed(self, system_id: str) -> bool:
        candidate = self._work / "candidates" / f"{system_id}.json"
        dataset = self._dataset / "systems" / f"{system_id}.json"
        return self._has_curves(candidate) or self._has_curves(dataset)

    def _config(self, system_id: str) -> Path:
        return self._dataset / "configs" / f"{system_id}.config.json"

    @staticmethod
    def _has_curves(path: Path) -> bool:
        if not path.is_file():
            return False
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return False
        if not isinstance(data, dict):
            return False
        liquidus = data.get("liquidus") or []
        return any(branch.get("points") for branch in liquidus)
