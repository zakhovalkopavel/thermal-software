"""Write freezing and boiling seeds when a water-salt config has none.

The seeds lie on the printed strokes. A config that already lists
liquidus branches is left unchanged.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Callable

import numpy as np
from PIL import Image

from aqueous_phase_diagrams.aqueous_phase_labels import AqueousPhaseLabels
from aqueous_phase_diagrams.composition_bounds import CompositionBounds
from aqueous_phase_diagrams.aqueous_stroke_walk import AqueousStrokeWalk
from aqueous_phase_diagrams.constants.aqueous_curves import WAYPOINT_STEP_PX
from aqueous_phase_diagrams.aqueous_water_axis import AqueousWaterAxis
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_figure_index import HandbookFigureIndex
from aqueous_phase_diagrams.handbook_system_stem import HandbookSystemStem
from source_extract.diagrams.builders.binary_calibrator import calibrate_binary
from source_extract.diagrams.config.diagram_config import DiagramConfig
from source_extract.diagrams.detection.ink_mask import ink_mask

WordReader = Callable[[np.ndarray], list[dict[str, Any]]]


class AqueousCurveSeeder:
    """Fill ``endMembers``, invariants, and liquidus seeds from the crop."""

    def __init__(
        self,
        *,
        crop_dir: Path,
        work_dir: Path,
        dataset_dir: Path,
        read_words: WordReader | None = None,
        index_path: Path | None = None,
    ) -> None:
        self._crops = crop_dir
        self._work = work_dir
        self._dataset = dataset_dir
        self._walk = AqueousStrokeWalk()
        self._labels = AqueousPhaseLabels()
        self._read_words = read_words or HandbookAxisLabels().words
        self._index = HandbookFigureIndex(
            index_path or work_dir.parent / "a3-solubility-handbook" / "figure-index.json"
        )

    def ensure(self, system_id: str) -> None:
        """Seed an empty config. Leave a config that already has liquidus branches."""
        system_id = self._stem(system_id)
        path = self._config(system_id)
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("liquidus"):
            return
        seeded = self.build(system_id, data)
        path.write_text(json.dumps(seeded, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def build(self, system_id: str, data: dict[str, Any] | None = None) -> dict[str, Any]:
        system_id = self._stem(system_id)
        config_data = data or json.loads(self._config(system_id).read_text(encoding="utf-8"))
        image = self._image(system_id)
        mask = ink_mask(image)
        config = DiagramConfig.from_dict(config_data, name=system_id)
        calibration = calibrate_binary(mask, config)
        words = self._read_words(image)
        formula = str(config_data["components"][1])
        allow_boiling = self._allow_boiling(config_data, formula)
        freezing, boiling = self._walk.paths(
            mask,
            calibration.frame,
            calibration.calibration,
            words,
            allow_boiling=allow_boiling,
        )
        surya = self._surya(system_id, config_data)
        pieces = self._walk.segments(freezing)
        seeded = self._seeded(
            config_data,
            calibration.calibration,
            calibration.frame,
            pieces,
            boiling,
            words,
            formula,
            surya,
        )
        source = dict(seeded.get("source") or {})
        if allow_boiling is not None:
            source["hasBoiling"] = allow_boiling
        seeded["source"] = source
        return seeded

    def _allow_boiling(self, data: dict[str, Any], formula: str) -> bool | None:
        source = data.get("source") or {}
        if "hasBoiling" in source:
            return bool(source["hasBoiling"])
        figure_text = str(source.get("figure") or "")
        try:
            figure = HandbookAxisLabels().figure_number(figure_text)
        except ValueError:
            return None
        return self._index.has_boiling(figure, formula)

    def _seeded(
        self,
        data: dict[str, Any],
        calibration: Any,
        frame: Any,
        pieces: list[list[tuple[float, float]]],
        boiling: list[tuple[float, float]] | None,
        words: list[dict[str, Any]],
        formula: str,
        surya: str,
    ) -> dict[str, Any]:
        seeded = dict(data)
        prefix = str(data.get("idPrefix") or "aq")
        ice_wt, ice_t = calibration.to_data(*pieces[0][0])
        water = AqueousWaterAxis()
        water_wt = water.composition(list(data.get("components") or []), str(data["axes"]["x"]["component"]))
        on_axis = water_wt is not None and water.on_axis(calibration, frame, water_wt)
        ice_end = water.pinned_end("ice", float(ice_t), water_wt, on_axis)
        if ice_end is None:
            ice_end = (round(float(ice_wt), 1), round(float(ice_t), 1))
        ice_end = (CompositionBounds().project(ice_end[0]), ice_end[1])
        end_members: dict[str, dict[str, float]] = {
            "ice": {"x": ice_end[0], "labelTemperature": ice_end[1]},
        }
        invariants: list[dict[str, Any]] = []
        liquidus: list[dict[str, Any]] = []
        phases = ["ice"]
        previous = "end:ice"
        for index, piece in enumerate(pieces):
            last = index == len(pieces) - 1
            phase, labelled = self._labels.name(
                piece,
                words,
                formula=formula,
                surya_text=surya,
                first=index == 0,
                last=last,
            )
            if phase not in phases:
                phases.append(phase)
            junction_id = f"{prefix}-j{index + 1}"
            pixel = piece[-1]
            wt, temperature = calibration.to_data(*pixel)
            invariants.append(
                self._invariant(junction_id, piece, pixel, wt, temperature, phase, labelled, last, boiling)
            )
            liquidus.append(self._branch(phase, previous, junction_id, piece))
            previous = junction_id
        if boiling:
            boil_wt, boil_t = calibration.to_data(*boiling[0])
            boil_end = water.pinned_end("boiling", float(boil_t), water_wt, on_axis)
            if boil_end is None:
                boil_end = (round(float(boil_wt), 1), round(float(boil_t), 1))
            boil_end = (CompositionBounds().project(boil_end[0]), boil_end[1])
            end_members["boiling"] = {"x": boil_end[0], "labelTemperature": boil_end[1]}
            phases.append("boiling")
            liquidus.append(self._branch("boiling", "end:boiling", previous, boiling))
        seeded["endMembers"] = end_members
        seeded["invariants"] = invariants
        seeded["liquidus"] = liquidus
        seeded["phases"] = phases
        return seeded

    def _invariant(
        self,
        junction_id: str,
        piece: list[tuple[float, float]],
        pixel: tuple[float, float],
        wt: float,
        temperature: float,
        phase: str,
        labelled: bool,
        last: bool,
        boiling: list[tuple[float, float]] | None,
    ) -> dict[str, Any]:
        reaction = "eutectic" if self._lowest(piece) else "peritectic"
        notes = None if labelled else "solid label not read; phase kept from the stroke"
        if last and boiling and self._meets(piece[-1], boiling[-1]):
            reaction = "peritectic"
        return {
            "id": junction_id,
            "type": "binary",
            "reaction": reaction,
            "phases": [phase],
            "label": {"temperature": None, "composition": None},
            "seedPixel": [round(pixel[0], 1), round(pixel[1], 1)],
            "nbs": [],
            "notes": notes,
        }

    def _lowest(self, piece: list[tuple[float, float]]) -> bool:
        return piece[-1][1] >= max(point[1] for point in piece) - 2

    def _meets(self, first: tuple[float, float], second: tuple[float, float]) -> bool:
        return ((first[0] - second[0]) ** 2 + (first[1] - second[1]) ** 2) ** 0.5 <= WAYPOINT_STEP_PX

    def _branch(
        self,
        phase: str,
        start: str,
        end: str,
        path: list[tuple[float, float]],
    ) -> dict[str, Any]:
        marks = self._marks(path)
        return {
            "phase": phase,
            "from": start,
            "to": end,
            "segments": [{"kind": "trace", "seedPixel": marks[0], "waypoints": marks[1:]}],
        }

    def _marks(self, path: list[tuple[float, float]]) -> list[list[float]]:
        if len(path) < 2:
            point = path[0]
            return [[round(point[0], 1), round(point[1], 1)]]
        chosen = [path[len(path) // 2]]
        step = max(1, WAYPOINT_STEP_PX)
        for index in range(step, len(path) - 1, step):
            chosen.append(path[index])
        ordered = sorted(chosen, key=lambda point: path.index(point) if point in path else 0)
        unique: list[list[float]] = []
        for point in ordered:
            mark = [round(point[0], 1), round(point[1], 1)]
            if mark not in unique:
                unique.append(mark)
        return unique

    def _surya(self, system_id: str, data: dict[str, Any]) -> str:
        caption = str((data.get("source") or {}).get("caption") or "")
        page = self._plate_page(system_id, caption)
        if page is None:
            return ""
        from heat_treatment_ocr.paths import ocr_job_dir

        path = ocr_job_dir("a3-solubility-handbook") / f"page-{page:04d}.txt"
        if not path.is_file():
            return ""
        return path.read_text(encoding="utf-8")

    def _plate_page(self, system_id: str, caption: str) -> int | None:
        crops = self._work / "crops.json"
        if crops.is_file():
            rows = json.loads(crops.read_text(encoding="utf-8")).get("systems") or []
            for row in rows:
                if row.get("id") == system_id and row.get("primaryPage"):
                    return int(row["primaryPage"])
        marker = "handbook p. "
        if marker in caption:
            tail = caption.split(marker, 1)[1]
            digits = "".join(ch for ch in tail.split(";", 1)[0] if ch.isdigit())
            if digits:
                return int(digits)
        return None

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
