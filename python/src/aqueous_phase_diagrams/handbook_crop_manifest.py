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
        host_crop = "tmp/sources/quenching/handbook-crops"
        for row in rows:
            ref = f"{CROP_REF_PREFIX}{row['id']}"
            sources[ref] = {
                "citation": (
                    f"Kirgintsev handbook plate crop for {row['system']}, "
                    f"Fig. {row['primaryFigure']}, printed p. {row['primaryPage']}."
                ),
                "file": f"{host_crop}/{row['id']}.png",
                "pageMapping": "pdfPage = printedPage + 0",
                "notes": "Single-page raster crop; use pdfPage 1.",
                "figures": [
                    {
                        "system": row["system"],
                        "figure": f"Fig. {row['primaryFigure']}",
                        "diagram": f"{row['formula']}–H2O",
                        "printedPage": 1,
                        "pdfPage": 1,
                    }
                ],
            }
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
