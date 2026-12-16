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
from aqueous_phase_diagrams.handbook_figure_index import HandbookFigureIndex
from aqueous_phase_diagrams.handbook_plate_draft import HandbookPlateDraft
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
        self._index = HandbookFigureIndex(index_path)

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
            fig_no = int(number)
            has_boiling = self._index.has_boiling(fig_no, str(entry["formula"]))
            closed = bool(figure.get("closedVolume"))
            plates.append(
                {
                    "figure": fig_no,
                    "captionPage": caption,
                    "platePage": self._locator.plate_page(fig_no, caption),
                    "closedVolume": closed,
                    "hasBoiling": has_boiling,
                    "kind": figure.get("kind"),
                }
            )
        primary = next((item for item in plates if not item["closedVolume"]), plates[0])
        for plate in plates:
            is_primary = plate["figure"] == primary["figure"]
            plate["draftId"] = HandbookPlateDraft.draft_id(
                system_id,
                int(plate["figure"]),
                primary=is_primary,
            )
            plate["plateRole"] = self._index.plate_role(
                int(plate["figure"]),
                primary=is_primary,
            )
            plate["label"] = HandbookPlateDraft.plate_label(
                figure=int(plate["figure"]),
                plate_role=str(plate["plateRole"]),
            )
        row = {
            "id": system_id,
            "system": handbook_system_name(str(entry["formula"])),
            "formula": entry["formula"],
            "plates": plates,
            "primaryFigure": primary["figure"],
            "primaryPage": primary["platePage"],
            "primaryDraftId": primary["draftId"],
        }
        if locate_only:
            return row
        crops: list[str] = []
        kept: list[dict[str, Any]] = []
        primary_crop: Path | None = None
        for plate in plates:
            draft_id = str(plate["draftId"])
            is_primary = plate["figure"] == primary["figure"]
            crop = self._crop_page(
                draft_id,
                int(plate["platePage"]),
                int(plate["captionPage"]),
                int(plate["figure"]),
                str(entry["formula"]),
                force,
            )
            if not is_primary and primary_crop is not None and self._same_plate_top(
                primary_crop, crop
            ):
                # Closed-volume crop fell back onto the atmospheric plate.
                self._drop_draft(draft_id)
                continue
            if is_primary:
                primary_crop = crop
            kept.append(plate)
            crops.append(str(crop))
            self._publish(system_id, draft_id, entry, plate, crop, force)
        row["plates"] = kept
        row["crop"] = crops[0] if crops else None
        row["crops"] = crops
        return row

    def _crop_page(
        self,
        draft_id: str,
        page: int,
        caption_page: int,
        figure: int,
        formula: str,
        force: bool,
    ) -> Path:
        dest = self._crop_dir / f"{draft_id}.png"
        previous: np.ndarray | None = None
        if dest.is_file() and not force:
            previous = np.array(Image.open(dest).convert("L"))
            if not self._diagram.stale(previous, figure, formula, self._formulas):
                return dest
        cache = self._work / "renders"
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
        self._sync_raster_cache(draft_id, dest)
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
        draft_id: str,
        entry: dict[str, Any],
        plate: dict[str, Any],
        crop: Path,
        force: bool,
    ) -> None:
        if self._reviewed(draft_id):
            return
        overlay = self._work / "overlays" / f"{draft_id}.png"
        candidate = self._work / "candidates" / f"{draft_id}.json"
        figure = int(plate["figure"])
        formula = str(entry["formula"])
        if (
            force
            or not overlay.is_file()
            or self._page_file(overlay)
            or self._overlay_size_mismatch(crop, overlay)
            or self._diagram.stale(
                np.array(Image.open(overlay).convert("L")),
                figure,
                formula,
                self._formulas,
            )
        ):
            overlay.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(crop, overlay)
            self._sync_raster_cache(draft_id, crop)
        if candidate.is_file() and not force:
            if not self._has_curves(candidate):
                data = json.loads(candidate.read_text(encoding="utf-8"))
                if (data.get("source") or {}).get("figure") != f"Fig. {figure}":
                    data["source"] = self._draft(system_id, draft_id, entry, plate)["source"]
                    candidate.write_text(
                        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8",
                    )
            return
        candidate.parent.mkdir(parents=True, exist_ok=True)
        candidate.write_text(
            json.dumps(self._draft(system_id, draft_id, entry, plate), ensure_ascii=False, indent=2)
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

    @staticmethod
    def _same_plate_top(primary: Path, other: Path) -> bool:
        """True when ``other`` is the same raster as the top of ``primary``."""
        with Image.open(primary) as left, Image.open(other) as right:
            a = np.asarray(left.convert("L"))
            b = np.asarray(right.convert("L"))
        if a.shape[1] != b.shape[1]:
            return False
        height = min(a.shape[0], b.shape[0])
        return bool(np.array_equal(a[:height, :], b[:height, :]))

    def _drop_draft(self, draft_id: str) -> None:
        """Remove a sibling draft that is a duplicate of the primary plate."""
        for path in (
            self._crop_dir / f"{draft_id}.png",
            self._work / "overlays" / f"{draft_id}.png",
            self._work / "candidates" / f"{draft_id}.json",
            self._work / "review-overlays" / f"{draft_id}.png",
            self._work
            / "renders"
            / f"{CROP_REF_PREFIX}{draft_id}-p1-{HANDBOOK_CROP_DPI}dpi.png",
        ):
            path.unlink(missing_ok=True)
        sources_path = self._dataset / "sources.json"
        if not sources_path.is_file():
            return
        data = json.loads(sources_path.read_text(encoding="utf-8"))
        sources = data.get("sources")
        if not isinstance(sources, dict):
            return
        sources.pop(f"{CROP_REF_PREFIX}{draft_id}", None)
        sources_path.write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    def _sync_raster_cache(self, draft_id: str, crop: Path) -> None:
        """Keep the Analyze render cache on the same pixels as the crop PNG."""
        cache = self._work / "renders" / f"{CROP_REF_PREFIX}{draft_id}-p1-{HANDBOOK_CROP_DPI}dpi.png"
        cache.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(crop, cache)

    @staticmethod
    def _matches(system_id: str, formula: str, requested: str) -> bool:
        needle = requested.strip().lower()
        legacy = "h2o-" + re.sub(r"[^A-Za-z0-9]", "", formula).lower()
        base = HandbookPlateDraft.primary_id(system_id).lower()
        return needle in {system_id.lower(), base, legacy}

    def _reviewed(self, draft_id: str) -> bool:
        candidate = self._work / "candidates" / f"{draft_id}.json"
        dataset = self._dataset / "systems" / f"{draft_id}.json"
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
        draft_id: str,
        entry: dict[str, Any],
        plate: dict[str, Any],
    ) -> dict[str, Any]:
        formula = str(entry["formula"])
        source: dict[str, Any] = {
            "ref": f"{CROP_REF_PREFIX}{draft_id}",
            "figure": f"Fig. {plate['figure']}",
            "diagram": f"{formula}–H2O ({RefKey.RussianPhaseEquilibriaHandbook.value})",
            "printedPage": 1,
            "pdfPage": 1,
            "caption": (
                f"Fig. {plate['figure']} drawn on handbook p. {plate['platePage']}; "
                f"caption p. {plate['captionPage']}."
            ),
            "closedVolume": bool(plate.get("closedVolume")),
            "plateRole": plate.get("plateRole"),
        }
        if plate.get("hasBoiling") is not None:
            source["hasBoiling"] = bool(plate["hasBoiling"])
        if plate.get("kind") is not None:
            source["kind"] = plate["kind"]
        return {
            "system": handbook_system_name(formula),
            "components": ["H2O", formula],
            "source": source,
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
