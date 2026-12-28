"""Write handbook crop sources and the crop manifest.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.constants.handbook_crop import CROP_REF_PREFIX


class HandbookCropManifest:
    """Dataset source rows and the work-dir crop list."""

    def __init__(self, *, work_dir: Path, dataset_dir: Path) -> None:
        self._work = work_dir
        self._dataset = dataset_dir

    def write(self, rows: list[dict[str, Any]]) -> None:
        self._sources(rows)
        path = self._work / "crops.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"systems": rows}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def _sources(self, rows: list[dict[str, Any]]) -> None:
        path = self._dataset / "sources.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        sources = data.setdefault("sources", {})
        host_crop = "tmp/sources/solutions/phase-diagrams/handbook-crops"
        for row in rows:
            plates = row.get("plates") or []
            base = f"{CROP_REF_PREFIX}{row['id']}"
            keep = {
                f"{CROP_REF_PREFIX}{plate.get('draftId') or row['id']}"
                for plate in plates
            } if plates else {base}
            for key in list(sources):
                if key == base or key.startswith(f"{base}-"):
                    if key not in keep:
                        del sources[key]
            if not plates:
                self._one_source(sources, host_crop, row, row["id"], int(row["primaryFigure"]), int(row["primaryPage"]))
                continue
            for plate in plates:
                draft_id = str(plate.get("draftId") or row["id"])
                self._one_source(
                    sources,
                    host_crop,
                    row,
                    draft_id,
                    int(plate["figure"]),
                    int(plate["platePage"]),
                )
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    @staticmethod
    def _one_source(
        sources: dict[str, Any],
        host_crop: str,
        row: dict[str, Any],
        draft_id: str,
        figure: int,
        page: int,
    ) -> None:
        ref = f"{CROP_REF_PREFIX}{draft_id}"
        sources[ref] = {
            "citation": (
                f"Kirgintsev handbook plate crop for {row['system']}, "
                f"Fig. {figure}, printed p. {page}."
            ),
            "file": f"{host_crop}/{draft_id}.png",
            "pageMapping": "pdfPage = printedPage + 0",
            "notes": "Single-page raster crop; use pdfPage 1.",
            "figures": [
                {
                    "system": row["system"],
                    "figure": f"Fig. {figure}",
                    "diagram": f"{row['formula']}–H2O",
                    "printedPage": 1,
                    "pdfPage": 1,
                }
            ],
        }
