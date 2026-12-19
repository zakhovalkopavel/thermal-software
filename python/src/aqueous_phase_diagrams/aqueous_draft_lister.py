"""Group primary and sibling plate drafts into one salt system row.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.handbook_plate_draft import HandbookPlateDraft
from phase_diagrams.review.draft_system_lister import DraftSystemLister


class AqueousDraftLister:
    """List Water–salt systems with ``plates[]`` for the review switch."""

    def __init__(self, *, work_root: Path, dataset_root: Path) -> None:
        self._inner = DraftSystemLister(work_root=work_root, dataset_root=dataset_root)
        self._work = work_root
        self._dataset = dataset_root

    def list_systems(self) -> list[dict[str, Any]]:
        rows = self._inner.list_systems()
        by_base: dict[str, dict[str, Any]] = {}
        extras: dict[str, list[dict[str, Any]]] = {}
        for row in rows:
            draft_id = str(row["id"])
            base = HandbookPlateDraft.primary_id(draft_id)
            plate = self._plate(row)
            if HandbookPlateDraft.is_sibling(draft_id):
                extras.setdefault(base.lower(), []).append(plate)
                continue
            entry = dict(row)
            entry["id"] = base
            entry["plates"] = [plate]
            entry["activeDraftId"] = draft_id
            by_base[base.lower()] = entry
        for key, plates in extras.items():
            if key not in by_base:
                first = plates[0]
                by_base[key] = {
                    "id": HandbookPlateDraft.primary_id(str(first["draftId"])),
                    "system": first.get("system") or first["draftId"],
                    "components": first.get("components") or [],
                    "diagramKind": "binary",
                    "source": first.get("source"),
                    "draftSource": first.get("draftSource") or "candidates",
                    "availableSources": first.get("availableSources") or ["candidates"],
                    "draftPath": first.get("draftPath"),
                    "n_invariants": first.get("n_invariants") or 0,
                    "n_boundaries": 0,
                    "n_isotherms": 0,
                    "n_liquidus": first.get("n_liquidus") or 0,
                    "contentScore": first.get("contentScore") or 0,
                    "hasImage": first.get("hasImage") or False,
                    "hasReport": False,
                    "imagePath": first.get("imagePath"),
                    "plates": [],
                    "activeDraftId": first["draftId"],
                }
            by_base[key]["plates"].extend(plates)
            by_base[key]["hasImage"] = bool(by_base[key].get("hasImage")) or any(
                plate.get("hasImage") for plate in plates
            )
        for entry in by_base.values():
            entry["plates"] = sorted(
                entry["plates"],
                key=lambda plate: (HandbookPlateDraft.is_sibling(str(plate["draftId"])), int(plate.get("figure") or 0)),
            )
            if entry["plates"]:
                entry["activeDraftId"] = entry["plates"][0]["draftId"]
        return sorted(by_base.values(), key=lambda item: str(item["id"]).lower())

    def resolve(self, system_id: str, preferred: str | None = None) -> dict[str, Any]:
        draft_id = preferred or system_id
        if preferred is None and not HandbookPlateDraft.is_sibling(system_id):
            for row in self.list_systems():
                if str(row["id"]).lower() == HandbookPlateDraft.primary_id(system_id).lower():
                    draft_id = str(row.get("activeDraftId") or row["id"])
                    break
        entry = self._inner.resolve(draft_id, preferred=None)
        salt_id = HandbookPlateDraft.primary_id(str(entry["id"]))
        entry["plates"] = self._plates_for(salt_id)
        entry["activeDraftId"] = entry["id"]
        entry["saltId"] = salt_id
        return entry

    def _plates_for(self, base_id: str) -> list[dict[str, Any]]:
        for row in self.list_systems():
            if str(row["id"]).lower() == base_id.lower():
                return list(row.get("plates") or [])
        return []

    def _plate(self, row: dict[str, Any]) -> dict[str, Any]:
        draft_id = str(row["id"])
        source = row.get("source") or {}
        figure = HandbookPlateDraft.figure_number(draft_id)
        if figure is None:
            text = str(source.get("figure") or "")
            digits = "".join(ch for ch in text if ch.isdigit())
            figure = int(digits) if digits else 0
        plate_role = str(source.get("plateRole") or ("detail" if HandbookPlateDraft.is_sibling(draft_id) else "atmospheric"))
        if source.get("closedVolume"):
            plate_role = "closedVolume"
        return {
            "draftId": draft_id,
            "figure": figure,
            "label": HandbookPlateDraft.plate_label(figure=figure, plate_role=plate_role),
            "closedVolume": bool(source.get("closedVolume")),
            "plateRole": plate_role,
            "hasBoiling": source.get("hasBoiling"),
            "hasImage": bool(row.get("hasImage")),
            "n_liquidus": row.get("n_liquidus") or 0,
            "n_invariants": row.get("n_invariants") or 0,
            "draftSource": row.get("draftSource"),
            "draftPath": row.get("draftPath"),
            "imagePath": row.get("imagePath"),
            "system": row.get("system"),
            "components": row.get("components"),
            "source": source,
            "availableSources": row.get("availableSources"),
            "contentScore": row.get("contentScore") or 0,
        }
