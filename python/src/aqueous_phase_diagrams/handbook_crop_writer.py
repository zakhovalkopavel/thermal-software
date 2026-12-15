"""Crop handbook plate pages and publish Water–salt review drafts.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path
from typing import Any, Callable

import numpy as np
from PIL import Image

from aqueous_phase_diagrams.constants.handbook_crop import (
    CROP_REF_PREFIX,
    HANDBOOK_CROP_DPI,
    HANDBOOK_PAGE_COUNT,
    PLATE_SEARCH_AFTER,
    PLATE_SEARCH_BEFORE,
)
from aqueous_phase_diagrams.handbook_crop_manifest import HandbookCropManifest
from aqueous_phase_diagrams.handbook_diagram_crop import HandbookDiagramCrop
from aqueous_phase_diagrams.handbook_plate_locator import HandbookPlateLocator
from aqueous_phase_diagrams.utils.handbook_system_id import handbook_system_id
from aqueous_phase_diagrams.utils.handbook_system_name import handbook_system_name
from page_ocr.render import render_page
from references import RefKey

RenderPage = Callable[[Path, int, int, Path], np.ndarray]


class HandbookCropWriter:
    """Render each salt plate, write the crop, and list the system for review."""

    def __init__(
        self,
        *,
        index_path: Path,
        ocr_dir: Path,
        djvu: Path,
        crop_dir: Path,
        work_dir: Path,
        dataset_dir: Path,
        render: RenderPage | None = None,
    ) -> None:
        self._index_path = index_path
        self._locator = HandbookPlateLocator(ocr_dir)
        self._djvu = djvu
        self._crop_dir = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir
        self._render = render or _render_cached
        self._diagram = HandbookDiagramCrop()
        self._formulas: list[str] = []

    def run(
        self,
        *,
        system: str | None = None,
        force: bool = False,
        locate_only: bool = False,
    ) -> dict[str, Any]:
        index = json.loads(self._index_path.read_text(encoding="utf-8"))
        figures = {int(item["figure"]): item for item in index["figures"]}
        self._formulas = [str(item["formula"]) for item in index["systems"]]
        rows: list[dict[str, Any]] = []
        for entry in index["systems"]:
            if not entry.get("figures"):
                continue
            system_id = handbook_system_id(str(entry["formula"]))
            if system and not self._matches(system_id, str(entry["formula"]), system):
                continue
            rows.append(self._one(entry, figures, system_id, force, locate_only))
        if not locate_only:
            HandbookCropManifest(work_dir=self._work, dataset_dir=self._dataset).write(rows)
        return {"systems": len(rows), "rows": rows}

    def _one(
        self,
        entry: dict[str, Any],
        figures: dict[int, dict[str, Any]],
        system_id: str,
        force: bool,
        locate_only: bool,
    ) -> dict[str, Any]:
        plates = []
        for number in entry["figures"]:
            figure = figures[int(number)]
            caption = int(figure["printedPage"])
            plates.append(
                {
                    "figure": int(number),
                    "captionPage": caption,
                    "platePage": self._locator.plate_page(int(number), caption),
                    "closedVolume": bool(figure.get("closedVolume")),
                }
            )
        primary = next((item for item in plates if not item["closedVolume"]), plates[0])
        row = {
            "id": system_id,
            "system": handbook_system_name(str(entry["formula"])),
            "formula": entry["formula"],
            "plates": plates,
            "primaryFigure": primary["figure"],
            "primaryPage": primary["platePage"],
        }
        if locate_only:
            return row
        crop = self._crop_page(
            system_id,
            int(primary["platePage"]),
            int(primary["captionPage"]),
            int(primary["figure"]),
            force,
        )
        row["crop"] = str(crop)
        self._publish(system_id, entry, primary, crop, force)
        return row

    def _crop_page(
        self,
        system_id: str,
        page: int,
        caption_page: int,
        figure: int,
        force: bool,
    ) -> Path:
        dest = self._crop_dir / f"{system_id}.png"
        previous: np.ndarray | None = None
        if dest.is_file() and not force:
            previous = np.array(Image.open(dest).convert("L"))
            formula = system_id[:-4] if system_id.endswith("-H2O") else system_id
            if not self._diagram.stale(previous, figure, formula, self._formulas):
                return dest
        cache = self._work / "renders"
        formula = system_id[:-4] if system_id.endswith("-H2O") else system_id
        image = self._render(self._djvu, page, HANDBOOK_CROP_DPI, cache)
        cropped = self._diagram.crop(image, figure, formula=formula)
        if self._diagram.is_page(cropped) or not self._diagram.mentions(cropped, formula):
            neighbor = self._crop_neighbor(caption_page, figure, cache, formula)
            if neighbor is not None:
                cropped = neighbor
        if previous is not None and not self._diagram.is_page(previous) and self._diagram.is_page(cropped):
            return dest
        dest.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(cropped).convert("RGB").save(dest)
        self._sync_raster_cache(system_id, dest)
        return dest

    def _crop_neighbor(
        self,
        caption_page: int,
        figure: int,
        cache: Path,
        formula: str,
    ) -> np.ndarray | None:
        """Try the caption page and neighbours when the first plate page is wrong."""
        start = max(1, caption_page - PLATE_SEARCH_BEFORE)
        stop = min(HANDBOOK_PAGE_COUNT, caption_page + PLATE_SEARCH_AFTER)
        pages = [caption_page] + [page for page in range(start, stop + 1) if page != caption_page]
        for page in pages:
            image = self._render(self._djvu, page, HANDBOOK_CROP_DPI, cache)
            cropped = self._diagram.crop(image, figure, exact=True, formula=formula)
            if not self._diagram.is_page(cropped) and self._diagram.mentions(cropped, formula):
                return cropped
        return None

    def _publish(
        self,
        system_id: str,
        entry: dict[str, Any],
        primary: dict[str, Any],
        crop: Path,
        force: bool,
    ) -> None:
        if self._reviewed(system_id):
            return
        overlay = self._work / "overlays" / f"{system_id}.png"
        candidate = self._work / "candidates" / f"{system_id}.json"
        figure = int(primary["figure"])
        if (
            force
            or not overlay.is_file()
            or self._page_file(overlay)
            or self._overlay_size_mismatch(crop, overlay)
            or self._diagram.stale(
                np.array(Image.open(overlay).convert("L")),
                figure,
                system_id[:-4] if system_id.endswith("-H2O") else system_id,
                self._formulas,
            )
        ):
            overlay.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(crop, overlay)
            self._sync_raster_cache(system_id, crop)
        if candidate.is_file() and not force:
            if not self._has_curves(candidate):
                data = json.loads(candidate.read_text(encoding="utf-8"))
                if (data.get("source") or {}).get("figure") != f"Fig. {primary['figure']}":
                    data["source"] = self._draft(system_id, entry, primary)["source"]
                    candidate.write_text(
                        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8",
                    )
            return
        candidate.parent.mkdir(parents=True, exist_ok=True)
        candidate.write_text(
            json.dumps(self._draft(system_id, entry, primary), ensure_ascii=False, indent=2)
            + "\n",
            encoding="utf-8",
        )

    def _page_file(self, path: Path) -> bool:
        with Image.open(path) as image:
            return image.width >= 2000 and image.height >= 3000

    @staticmethod
    def _overlay_size_mismatch(crop: Path, overlay: Path) -> bool:
        if not overlay.is_file():
            return True
        with Image.open(crop) as cropped, Image.open(overlay) as shown:
            return cropped.size != shown.size

    def _sync_raster_cache(self, system_id: str, crop: Path) -> None:
        """Keep the Analyze render cache on the same pixels as the crop PNG."""
        cache = self._work / "renders" / f"{CROP_REF_PREFIX}{system_id}-p1-{HANDBOOK_CROP_DPI}dpi.png"
        cache.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(crop, cache)

    @staticmethod
    def _matches(system_id: str, formula: str, requested: str) -> bool:
        needle = requested.strip().lower()
        legacy = "h2o-" + re.sub(r"[^A-Za-z0-9]", "", formula).lower()
        return needle in {system_id.lower(), legacy}

    def _reviewed(self, system_id: str) -> bool:
        candidate = self._work / "candidates" / f"{system_id}.json"
        dataset = self._dataset / "systems" / f"{system_id}.json"
        return self._has_curves(candidate) or dataset.is_file()

    def _has_curves(self, path: Path) -> bool:
        if not path.is_file():
            return False
        data = json.loads(path.read_text(encoding="utf-8"))
        liquidus = data.get("liquidus") or []
        return any(branch.get("points") for branch in liquidus) or bool(
            data.get("invariantPoints")
        )

    def _draft(
        self,
        system_id: str,
        entry: dict[str, Any],
        primary: dict[str, Any],
    ) -> dict[str, Any]:
        formula = str(entry["formula"])
        return {
            "system": handbook_system_name(formula),
            "components": ["H2O", formula],
            "source": {
                "ref": f"{CROP_REF_PREFIX}{system_id}",
                "figure": f"Fig. {primary['figure']}",
                "diagram": f"{formula}–H2O ({RefKey.RussianPhaseEquilibriaHandbook.value})",
                "printedPage": 1,
                "pdfPage": 1,
                "caption": (
                    f"Fig. {primary['figure']} drawn on handbook p. {primary['platePage']}; "
                    f"caption p. {primary['captionPage']}."
                ),
            },
            "liquidus": [],
            "invariantPoints": [],
        }

def _render_cached(djvu: Path, page: int, dpi: int, cache_dir: Path) -> np.ndarray:
    return render_page(
        djvu,
        page,
        dpi=dpi,
        cache_dir=cache_dir,
        cache_stem="handbook",
    )
