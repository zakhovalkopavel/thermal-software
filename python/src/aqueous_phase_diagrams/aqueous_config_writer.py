"""Write a binary config for a handbook crop that has no config yet.

The config names the frame of the primary figure and the printed axis
labels. Curve seeds stay empty until a later Seed or Analyze with seeds.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Callable

import numpy as np
from PIL import Image

from aqueous_phase_diagrams.constants.handbook_axes import FRAME_PAD_PX
from aqueous_phase_diagrams.handbook_axis_ends import HandbookAxisEnds
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_composition_scale import HandbookCompositionScale
from aqueous_phase_diagrams.handbook_axis_levels import HandbookAxisLevels
from aqueous_phase_diagrams.handbook_axis_ticks import HandbookAxisTicks
from aqueous_phase_diagrams.handbook_axis_words import HandbookAxisWords
from aqueous_phase_diagrams.handbook_figure_index import HandbookFigureIndex
from aqueous_phase_diagrams.handbook_frame_finder import HandbookFrameFinder
from aqueous_phase_diagrams.handbook_plate_draft import HandbookPlateDraft
from aqueous_phase_diagrams.handbook_salt_match import HandbookSaltMatch
from aqueous_phase_diagrams.handbook_system_stem import HandbookSystemStem
from aqueous_phase_diagrams.handbook_tick_ocr import HandbookTickOcr
from aqueous_phase_diagrams.utils.handbook_system_name import handbook_system_name
from source_extract.diagrams.detection.frame_detector import detect_frame
from source_extract.diagrams.detection.ink_mask import ink_mask
from source_extract.diagrams.detection.tick_detector import detect_ticks

WordReader = Callable[[np.ndarray], list[dict[str, Any]]]
_SLUG = re.compile(r"[^A-Za-z0-9]")


class AqueousConfigWriter:
    """Create ``configs/<system>.config.json`` from the crop and its draft."""

    def __init__(
        self,
        *,
        crop_dir: Path,
        work_dir: Path,
        dataset_dir: Path,
        read_words: WordReader | None = None,
        formulas: list[str] | None = None,
        index_path: Path | None = None,
    ) -> None:
        self._crops = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir
        self._frames = HandbookFrameFinder()
        self._labels = HandbookAxisLabels()
        self._ends = HandbookAxisEnds()
        self._ticks = HandbookAxisTicks()
        self._levels = HandbookAxisLevels(self._labels)
        self._tick_ocr = HandbookTickOcr(self._labels)
        self._read_words = read_words or self._labels.words
        self._formulas = list(formulas or [])
        self._salts = HandbookSaltMatch()
        self._index = HandbookFigureIndex(
            index_path or work_dir.parent / "a3-solubility-handbook" / "figure-index.json"
        )

    def ensure(self, system_id: str) -> None:
        """Write the config when it is missing. Leave an existing config alone."""
        system_id = self._stem(system_id)
        if self._config(system_id).is_file():
            return
        self.rewrite(system_id)

    def rewrite(self, system_id: str) -> None:
        """Rebuild the config from the crop. Curve seeds start empty."""
        system_id = self._stem(system_id)
        path = self._config(system_id)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(self.build(system_id), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    def build(self, system_id: str) -> dict[str, Any]:
        system_id = self._stem(system_id)
        candidate = self._candidate(system_id)
        image = self._image(system_id)
        mask = ink_mask(image)
        words = self._read_words(image)
        formula = str(candidate["components"][1])
        other = self._salts.other_formula(
            [str(word["text"]) for word in words],
            formula,
            self._formulas,
        )
        if other is not None:
            raise ValueError(f"crop names {other}, not {formula}")
        figure = self._labels.figure_number(str(candidate["source"]["figure"]))
        box = self._frame_box(mask, words, figure)
        search = self._search_box(box, image.shape)
        frame = detect_frame(mask, search)
        ticks = self._scale_ticks(mask, frame, words)
        x_pairs, y_pairs = self._scales(image, words, frame.corners(), ticks)
        x_ticks = [value for _pixel, value in x_pairs]
        y_ticks = [value for _pixel, value in y_pairs]
        source = dict(candidate["source"])
        self._annotate_source(source, formula, system_id)
        return {
            "system": candidate.get("system") or handbook_system_name(formula),
            "components": list(candidate["components"]),
            "output": f"systems/{system_id}.json",
            "idPrefix": _SLUG.sub("", formula).lower(),
            "source": source,
            "frameSearchBox": list(search),
            "axisPointers": True,
            "curveFit": True,
            "axes": {
                "x": {
                    "component": formula,
                    "ticks": x_ticks,
                    "tickPixels": [pixel for pixel, _value in x_pairs],
                },
                "y": {
                    "ticks": y_ticks,
                    "tickPixels": [pixel for pixel, _value in y_pairs],
                },
            },
            "phases": ["ice"],
            "endMembers": {},
            "invariants": [],
            "liquidus": [],
        }

    def _scales(
        self,
        image: np.ndarray,
        words: list[dict[str, Any]],
        corners: dict[str, tuple[float, float]],
        ticks: dict[str, list[float]],
    ) -> tuple[list[tuple[float, float]], list[tuple[float, float]]]:
        found: list[tuple[int, list[tuple[float, float]], list[tuple[float, float]]]] = []
        errors: list[str] = []
        sources = [words]
        if self._read_words == self._labels.words:
            sources.insert(0, self._tick_ocr.words(image, corners, ticks))
            sources.insert(0, self._tick_ocr.strip_words(image, corners, ticks) + words)
        for index, source in enumerate(sources):
            try:
                self._labels.axis_ticks(source, corners, ticks)
                pairs = self._labels.axis_pairs(source, corners, ticks)
                y_pairs = self._ticks.consistent(pairs[1])
                if len(y_pairs) < 2:
                    raise ValueError("y axis labels do not form a scale")
                self._ends.check(source, corners, pairs[0])
                found.append((index, pairs[0], y_pairs))
            except ValueError as exc:
                errors.append(str(exc))
        if not found:
            raise ValueError("; ".join(errors) or "axis labels do not form a scale")
        # Tick-window reads, then the bottom strip, then the page. The first wins a tie.
        rank = {1: 0, 0: 1, 2: 2}
        found.sort(key=lambda item: rank.get(item[0], item[0]))
        x_pairs = HandbookCompositionScale().choose([item[1] for item in found])
        if len(x_pairs) < 2:
            raise ValueError("x axis labels do not form a scale")
        y_pairs = max((item[2] for item in found), key=len)
        return x_pairs, y_pairs

    def _scale_ticks(
        self,
        mask: np.ndarray,
        frame: Any,
        words: list[dict[str, Any]],
    ) -> dict[str, list[float]]:
        ticks = detect_ticks(mask, frame)
        corners = frame.corners()
        signed = HandbookAxisWords().signed(words)
        merged = self._ticks.merged(ticks, frame, corners)
        leveled = self._levels.pixels(mask, frame, signed, merged)
        bottom = self._ticks.along_x(ticks, corners, signed, self._labels.number)
        return {**ticks, "bottom": bottom, "left": self._ticks.even(leveled)}

    def _frame_box(
        self,
        mask: np.ndarray,
        words: list[dict[str, Any]],
        figure: int,
    ) -> tuple[int, int, int, int]:
        """Frame under the caption, or the crop frame when the caption was cut off."""
        boxes = self._frames.boxes(mask)
        try:
            caption = self._labels.caption_point(words, figure)
            return self._frames.nearest_below(boxes, caption)
        except ValueError:
            if not boxes:
                raise
            return boxes[0]

    def _annotate_source(self, source: dict[str, Any], formula: str, draft_id: str) -> None:
        try:
            figure = self._labels.figure_number(str(source.get("figure") or ""))
        except ValueError:
            return
        has_boiling = self._index.has_boiling(figure, formula)
        if has_boiling is not None:
            source["hasBoiling"] = has_boiling
        source["closedVolume"] = self._index.closed_volume(figure)
        kind = self._index.kind(figure)
        if kind is not None:
            source["kind"] = kind
        source["plateRole"] = self._index.plate_role(
            figure,
            primary=not HandbookPlateDraft.is_sibling(draft_id),
        )

    def _candidate(self, system_id: str) -> dict[str, Any]:
        path = self._work / "candidates" / f"{system_id}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or "components" not in data or "source" not in data:
            raise ValueError(f"{system_id}: crop draft has no components or source")
        return data

    def _image(self, system_id: str) -> np.ndarray:
        path = self._crops / f"{system_id}.png"
        if not path.is_file():
            raise FileNotFoundError(f"crop not found: {path}")
        return np.array(Image.open(path).convert("L"))

    def _stem(self, system_id: str) -> str:
        return HandbookSystemStem().resolve(
            system_id,
            work_dir=self._work,
            dataset_dir=self._dataset,
            crop_dir=self._crops,
        )

    def _config(self, system_id: str) -> Path:
        return self._dataset / "configs" / f"{system_id}.config.json"

    @staticmethod
    def _search_box(
        box: tuple[int, int, int, int],
        shape: tuple[int, ...],
    ) -> tuple[int, int, int, int]:
        height, width = int(shape[0]), int(shape[1])
        x0, y0, x1, y1 = box
        return (
            max(0, x0 - FRAME_PAD_PX),
            max(0, y0 - FRAME_PAD_PX),
            min(width, x1 + FRAME_PAD_PX),
            min(height, y1 + FRAME_PAD_PX),
        )
