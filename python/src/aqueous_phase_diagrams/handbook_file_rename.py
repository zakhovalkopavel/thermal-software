"""Rename water-salt files from ``h2o-licl`` to the system name ``LiCl-H2O``.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from aqueous_phase_diagrams.constants.handbook_crop import CROP_REF_PREFIX
from aqueous_phase_diagrams.utils.handbook_system_id import handbook_system_id

_OLD = re.compile(r"^h2o-[a-z0-9]+$")


class HandbookFileRename:
    """Move existing water-salt artifacts onto the salt-first file stem."""

    def __init__(self, *, crop_dir: Path, work_dir: Path, dataset_dir: Path) -> None:
        self._crops = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir

    def run(self) -> dict[str, str]:
        mapping = self._mapping()
        for old, new in mapping.items():
            self._rename_stem(old, new)
        self._rewrite_sources(mapping)
        self._rewrite_manifest(mapping)
        return mapping

    def _mapping(self) -> dict[str, str]:
        found: dict[str, str] = {}
        candidates = self._work / "candidates"
        if not candidates.is_dir():
            return found
        for path in sorted(candidates.glob("*.json")):
            if _OLD.match(path.stem) is None:
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            formula = self._formula(data)
            if formula is None:
                continue
            found[path.stem] = handbook_system_id(formula)
        return found

    def _rename_stem(self, old: str, new: str) -> None:
        pairs = [
            (self._crops / f"{old}.png", self._crops / f"{new}.png"),
            (self._work / "candidates" / f"{old}.json", self._work / "candidates" / f"{new}.json"),
            (self._work / "overlays" / f"{old}.png", self._work / "overlays" / f"{new}.png"),
            (self._work / "review" / f"{old}.md", self._work / "review" / f"{new}.md"),
            (self._work / "review-overlays" / f"{old}.png", self._work / "review-overlays" / f"{new}.png"),
            (self._dataset / "systems" / f"{old}.json", self._dataset / "systems" / f"{new}.json"),
            (self._dataset / "overlays" / f"{old}.png", self._dataset / "overlays" / f"{new}.png"),
            (
                self._dataset / "configs" / f"{old}.config.json",
                self._dataset / "configs" / f"{new}.config.json",
            ),
        ]
        for source, dest in pairs:
            self._move(source, dest)
        self._rename_prefixed(self._work / "overlays", old, new)
        self._rename_prefixed(self._work / "review-sessions", old, new)
        confirmed = self._work / "review-data" / "confirmed" / old
        if confirmed.is_dir():
            target = confirmed.with_name(new)
            if not target.exists():
                confirmed.rename(target)
            self._rename_prefixed(target, old, new)
        candidate = self._work / "candidates" / f"{new}.json"
        if candidate.is_file():
            self._rewrite_candidate(candidate, old, new)
        config = self._dataset / "configs" / f"{new}.config.json"
        if config.is_file():
            self._rewrite_config(config, old, new)

    def _rename_prefixed(self, folder: Path, old: str, new: str) -> None:
        if not folder.is_dir():
            return
        for path in list(folder.iterdir()):
            if path.name == old or path.name.startswith(old + ".") or path.name.startswith(old + "-"):
                dest = path.with_name(new + path.name[len(old) :])
                self._move(path, dest)

    @staticmethod
    def _move(source: Path, dest: Path) -> None:
        if not source.exists() or dest.exists():
            return
        dest.parent.mkdir(parents=True, exist_ok=True)
        source.rename(dest)

    def _rewrite_candidate(self, path: Path, old: str, new: str) -> None:
        data = json.loads(path.read_text(encoding="utf-8"))
        source = data.get("source")
        if isinstance(source, dict) and source.get("ref") == f"{CROP_REF_PREFIX}{old}":
            source["ref"] = f"{CROP_REF_PREFIX}{new}"
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def _rewrite_config(self, path: Path, old: str, new: str) -> None:
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("output") == f"systems/{old}.json":
            data["output"] = f"systems/{new}.json"
        source = data.get("source")
        if isinstance(source, dict) and source.get("ref") == f"{CROP_REF_PREFIX}{old}":
            source["ref"] = f"{CROP_REF_PREFIX}{new}"
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def _rewrite_sources(self, mapping: dict[str, str]) -> None:
        path = self._dataset / "sources.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        sources = data.get("sources") or {}
        for old, new in mapping.items():
            old_ref = f"{CROP_REF_PREFIX}{old}"
            new_ref = f"{CROP_REF_PREFIX}{new}"
            entry = sources.pop(old_ref, None)
            if entry is None:
                continue
            file_name = str(entry.get("file") or "")
            entry["file"] = file_name.replace(f"{old}.png", f"{new}.png")
            sources[new_ref] = entry
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def _rewrite_manifest(self, mapping: dict[str, str]) -> None:
        path = self._work / "crops.json"
        if not path.is_file():
            return
        data = json.loads(path.read_text(encoding="utf-8"))
        for row in data.get("systems") or []:
            old = str(row.get("id") or "")
            if old in mapping:
                row["id"] = mapping[old]
                crop = str(row.get("crop") or "")
                row["crop"] = crop.replace(f"{old}.png", f"{mapping[old]}.png")
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    @staticmethod
    def _formula(data: object) -> str | None:
        if not isinstance(data, dict):
            return None
        components = data.get("components")
        if isinstance(components, list) and len(components) == 2:
            return str(components[1])
        system = str(data.get("system") or "")
        if system.endswith("-H2O"):
            return system[: -len("-H2O")]
        return None
