"""Crop a handbook page to the primary water-salt diagram.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import numpy as np

from aqueous_phase_diagrams.constants.handbook_crop import (
    CAPTION_BAND_SCALE,
    CAPTION_BELOW_FRAME_PX,
    CAPTION_CENTER_WEIGHT,
    CAPTION_FRAME_SIDE_PX,
    DIAGRAM_PAD_BOTTOM_PX,
    DIAGRAM_PAD_LEFT_PX,
    DIAGRAM_PAD_RIGHT_PX,
    DIAGRAM_PAD_TOP_PX,
    FRAME_TOP_BAND_PX,
    FRAME_TOP_INK_FRACTION,
    INK_THRESHOLD,
    PAGE_MIN_HEIGHT_PX,
    PAGE_MIN_WIDTH_PX,
    SALT_LABEL_RATIO,
)
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels
from aqueous_phase_diagrams.handbook_frame_finder import HandbookFrameFinder
from aqueous_phase_diagrams.handbook_salt_match import HandbookSaltMatch
from aqueous_phase_diagrams.handbook_unclaimed_frame import HandbookUnclaimedFrame
from source_extract.diagrams.detection.ink_mask import ink_mask


class HandbookDiagramCrop:
    """Cut the figure frame, axis labels, and short caption out of the page."""

    def __init__(self) -> None:
        self._labels = HandbookAxisLabels()
        self._frames = HandbookFrameFinder()
        self._unclaimed = HandbookUnclaimedFrame()
        self._salts = HandbookSaltMatch()

    def crop(
        self,
        image: np.ndarray,
        figure: int,
        *,
        exact: bool = False,
        formula: str | None = None,
    ) -> np.ndarray:
        """Return the diagram crop. A page with no matching frame stays whole."""
        caption_matched = False
        try:
            box = self._box(image, figure, exact=exact)
            x0, y0, x1, y1 = box
            cut = image[y0:y1, x0:x1]
            caption_matched = True
        except ValueError:
            cut = image
        # Keep a caption-matched crop unless the cut caption is another figure
        # (band OCR can misread CaCl₂ Fig. 51 as "54"). Do not replace a true
        # caption hit with a same-salt sibling (KNO₃ closed volume).
        wrong_figure = caption_matched and self.names_other_figure(cut, figure)
        if formula and (
            wrong_figure
            or (not caption_matched and (self.is_page(cut) or not self.mentions(cut, formula)))
        ):
            named = self._named_crop(image, formula)
            # Do not substitute another plate of the same salt (e.g. Atm. Fig. 390
            # for a missing Closed Fig. 391 caption).
            if named is not None and (
                wrong_figure or not self.names_other_figure(named, figure)
            ):
                return named
        return cut

    def is_page(self, image: np.ndarray) -> bool:
        height, width = image.shape[:2]
        return width >= PAGE_MIN_WIDTH_PX and height >= PAGE_MIN_HEIGHT_PX

    def _box(self, image: np.ndarray, figure: int, *, exact: bool = False) -> tuple[int, int, int, int]:
        words = self._labels.words(image)
        frames = self._frames.boxes(ink_mask(image))
        points = (
            self._labels.exact_caption_points(words, figure)
            if exact
            else self._labels.caption_points(words, figure)
        )
        try:
            caption, frame = self._caption_frame(points, frames)
        except ValueError:
            try:
                caption, frame = self._band_frame(image, frames, figure)
            except ValueError:
                caption, frame = self._unclaimed.choose(
                    frames,
                    words,
                    figure,
                    self._caption_belongs,
                )
        height, width = image.shape[:2]
        x0 = max(0, frame[0] - DIAGRAM_PAD_LEFT_PX)
        y0 = max(0, frame[1] - DIAGRAM_PAD_TOP_PX)
        x1 = min(width, frame[2] + DIAGRAM_PAD_RIGHT_PX)
        y1 = min(height, max(frame[3], int(caption[1])) + DIAGRAM_PAD_BOTTOM_PX)
        y1 = self._stop_before_next_frame(frames, frame, y1)
        if x1 - x0 < 80 or y1 - y0 < 80:
            raise ValueError("diagram crop is empty")
        return x0, y0, x1, y1

    def _caption_frame(
        self,
        points: list[tuple[float, float]],
        frames: list[tuple[int, int, int, int]],
    ) -> tuple[tuple[float, float], tuple[int, int, int, int]]:
        """Caption printed under its frame, not a running header higher on the page."""
        if not points:
            raise ValueError("caption was not read on the plate")
        best: tuple[float, tuple[float, float], tuple[int, int, int, int]] | None = None
        for point in points:
            caption_x, caption_y = point
            for frame in frames:
                if not self._caption_belongs(point, frame):
                    continue
                x0, _y0, x1, y1 = frame
                center = (x0 + x1) / 2.0
                score = abs(caption_y - y1) + abs(caption_x - center) * CAPTION_CENTER_WEIGHT
                if best is None or score < best[0]:
                    best = (score, point, frame)
        if best is not None:
            return best[1], best[2]
        raise ValueError("no frame beside the figure caption")

    def _caption_belongs(self, point: tuple[float, float], frame: tuple[int, int, int, int]) -> bool:
        caption_x, caption_y = point
        x0, y0, x1, y1 = frame
        below = y1 - 8 <= caption_y <= y1 + CAPTION_BELOW_FRAME_PX
        beside = y0 - 8 <= caption_y <= y1 + 8 and (
            x1 - 8 <= caption_x <= x1 + CAPTION_FRAME_SIDE_PX + 80
            or x0 - CAPTION_FRAME_SIDE_PX - 80 <= caption_x <= x0 + 8
        )
        if not (below or beside):
            return False
        if below and not (x0 - CAPTION_FRAME_SIDE_PX <= caption_x <= x1 + CAPTION_FRAME_SIDE_PX):
            return False
        return True

    def _band_frame(
        self,
        image: np.ndarray,
        frames: list[tuple[int, int, int, int]],
        figure: int,
    ) -> tuple[tuple[float, float], tuple[int, int, int, int]]:
        """Read the caption strip of each frame when the full-page pass missed it."""
        height, width = image.shape[:2]
        for frame in frames:
            x0, y0, x1, y1 = frame
            left = max(0, x0 - DIAGRAM_PAD_LEFT_PX)
            right = min(width, x1 + CAPTION_FRAME_SIDE_PX + 80)
            top = max(0, y0)
            bottom = min(height, y1 + CAPTION_BELOW_FRAME_PX)
            band = image[top:bottom, left:right]
            if band.size == 0:
                continue
            # Prefer the enlarged band: scale 1 often misreads 51 as 54 on CaCl₂.
            for scale in (CAPTION_BAND_SCALE, 1):
                words = self._labels.words(self._scaled(band, scale))
                for point in self._labels.exact_caption_points(words, figure):
                    shifted = (point[0] / scale + left, point[1] / scale + top)
                    if self._caption_belongs(shifted, frame):
                        return shifted, frame
        if len(frames) == 1 and self._figure_mentioned(image, figure):
            frame = frames[0]
            return (float(frame[0] + frame[2]) / 2.0, float(frame[3] + 24)), frame
        raise ValueError(f"caption Рис. {figure} was not read beside a frame")

    def _named_crop(self, image: np.ndarray, formula: str) -> np.ndarray | None:
        """Frame whose printed label is this salt, when the figure number was missed."""
        frames = self._frames.boxes(ink_mask(image))
        height, width = image.shape[:2]
        best: tuple[float, np.ndarray] | None = None
        for frame in frames:
            x0 = max(0, frame[0] - DIAGRAM_PAD_LEFT_PX)
            y0 = max(0, frame[1] - DIAGRAM_PAD_TOP_PX)
            x1 = min(width, frame[2] + DIAGRAM_PAD_RIGHT_PX)
            y1 = min(height, frame[3] + DIAGRAM_PAD_BOTTOM_PX)
            y1 = self._stop_before_next_frame(frames, frame, y1)
            cut = image[y0:y1, x0:x1]
            if cut.size == 0:
                continue
            score = self._salt_score(cut, formula)
            if score < SALT_LABEL_RATIO:
                continue
            if best is None or score > best[0]:
                best = (score, cut)
        if best is None:
            return None
        return best[1]

    def mentions(self, image: np.ndarray, formula: str) -> bool:
        return self._salt_score(image, formula) >= SALT_LABEL_RATIO

    def names_other_figure(self, image: np.ndarray, figure: int) -> bool:
        """True when the crop caption is a different figure number."""
        claimed = self._labels.claimed_figures(self._labels.words(image))
        if figure in claimed:
            return False
        return any(number != figure for number in claimed)

    def stale(self, image: np.ndarray, figure: int, formula: str, formulas: list[str]) -> bool:
        """True when a saved crop is the wrong plate or has lost a frame edge."""
        if self.is_page(image) or self.names_other_figure(image, figure):
            return True
        if self.missing_frame_top(image) or self.missing_frame_bottom(image):
            return True
        return self.other_salt(image, formula, formulas) is not None

    def other_salt(self, image: np.ndarray, formula: str, formulas: list[str]) -> str | None:
        """Printed salt on the crop when it is not ``formula``."""
        words = [word["text"] for word in self._labels.words(image)]
        return self._salts.other_formula(words, formula, formulas)

    def missing_frame_top(self, image: np.ndarray) -> bool:
        """True when the crop starts below the top frame line."""
        return self._missing_frame_edge(image, top=True)

    def missing_frame_bottom(self, image: np.ndarray) -> bool:
        """True when the crop ends above the bottom frame line."""
        return self._missing_frame_edge(image, top=False)

    def _missing_frame_edge(self, image: np.ndarray, *, top: bool) -> bool:
        frames = self._frames.boxes(ink_mask(image))
        if not frames:
            return False
        x0, y0, x1, y1 = frames[0]
        edge = y0 if top else y1
        band_top = max(0, edge - FRAME_TOP_BAND_PX)
        band_bottom = min(image.shape[0], edge + FRAME_TOP_BAND_PX)
        band = image[band_top:band_bottom, x0:x1]
        if band.size == 0 or x1 <= x0:
            return False
        ink = int((band < INK_THRESHOLD).any(axis=0).sum())
        return ink < (x1 - x0) * FRAME_TOP_INK_FRACTION

    def _salt_score(self, image: np.ndarray, formula: str) -> float:
        words = [word["text"] for word in self._labels.words(image)]
        return self._salts.score(words, formula)

    def _figure_mentioned(self, image: np.ndarray, figure: int) -> bool:
        words = self._labels.words(image)
        return bool(self._labels.exact_caption_points(words, figure))

    @staticmethod
    def _scaled(image: np.ndarray, scale: int) -> np.ndarray:
        if scale == 1:
            return image
        from PIL import Image

        picture = Image.fromarray(image)
        grown = picture.resize((picture.width * scale, picture.height * scale), Image.Resampling.NEAREST)
        return np.array(grown)

    @staticmethod
    def _stop_before_next_frame(
        frames: list[tuple[int, int, int, int]],
        frame: tuple[int, int, int, int],
        y1: int,
    ) -> int:
        x0, _y0, x1, y_bottom = frame
        next_tops = [
            other[1]
            for other in frames
            if other[1] > y_bottom + 8 and other[0] < x1 and other[2] > x0
        ]
        if not next_tops:
            return y1
        return min(y1, min(next_tops) - 8)
