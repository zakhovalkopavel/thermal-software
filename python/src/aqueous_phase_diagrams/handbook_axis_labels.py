"""Read printed axis numbers and figure captions from a plate scan.

Tick labels are diagram labels used only to calibrate the frame.
They are not solubility points for the dataset.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import re
from typing import Any

from aqueous_phase_diagrams.handbook_axis_number import HandbookAxisNumber
from aqueous_phase_diagrams.handbook_axis_words import HandbookAxisWords

import numpy as np
from PIL import Image

from aqueous_phase_diagrams.constants.handbook_axes import (
    AXIS_LABEL_BAND_PX,
    AXIS_LABEL_SIDE_PX,
    CAPTION_GAP_PX,
    CAPTION_LINE_PX,
    CAPTION_PREFIXES,
    MIN_AXIS_TICKS,
    OCR_CONFIG,
    OCR_LANG,
    SCALE_RESIDUAL_FRACTION,
    SCALE_SPACING_FRACTION,
    TICK_MATCH_FRACTION,
)
from aqueous_phase_diagrams.constants.handbook_crop import CAPTION_DIGIT_MISREADS

_FIGURE = re.compile(r"Fig\.\s*(\d+)", re.I)


class HandbookAxisLabels:
    """Match OCR words to frame ticks and to the short figure caption."""

    def words(self, image: np.ndarray) -> list[dict[str, Any]]:
        """Tesseract boxes for one plate. Diagram labels stay on this path."""
        import pytesseract

        picture = Image.fromarray(image).convert("L")
        data = pytesseract.image_to_data(
            picture,
            lang=OCR_LANG,
            config=OCR_CONFIG,
            output_type=pytesseract.Output.DICT,
        )
        found: list[dict[str, Any]] = []
        for index, text in enumerate(data["text"]):
            token = str(text).strip()
            if not token:
                continue
            found.append(
                {
                    "text": token,
                    "left": float(data["left"][index]),
                    "top": float(data["top"][index]),
                    "width": float(data["width"][index]),
                    "height": float(data["height"][index]),
                }
            )
        return found

    def figure_number(self, figure: str) -> int:
        match = _FIGURE.search(figure)
        if match is None:
            raise ValueError(f"figure label has no number: {figure!r}")
        return int(match.group(1))

    def caption_point(self, words: list[dict[str, Any]], figure: int) -> tuple[float, float]:
        """Centre of the short caption number that belongs to ``Рис. N``."""
        matches = self.caption_points(words, figure)
        if not matches:
            raise ValueError(f"caption Рис. {figure} was not read on the plate")
        matches.sort(key=lambda point: point[1])
        return matches[-1]

    def exact_caption_points(self, words: list[dict[str, Any]], figure: int) -> list[tuple[float, float]]:
        """Caption centres whose printed number is exactly ``figure``."""
        points = list(self._caption_matches(words, figure, near=False))
        for word in words:
            if self._figure_token(word["text"]) == figure or self._glued_figure(word["text"]) == figure:
                points.append(self._center(word))
        return self._unique(points)

    def caption_points(self, words: list[dict[str, Any]], figure: int) -> list[tuple[float, float]]:
        """Every caption centre that can belong to ``figure`` on this plate."""
        exact = self._caption_matches(words, figure, near=False)
        points = list(exact)
        if not exact:
            claimed = self._claimed_figures(words)
            for point, number in self._near_caption_points(words, figure):
                if number in claimed:
                    continue
                points.append(point)
        for word in words:
            if self._figure_token(word["text"]) == figure:
                points.append(self._center(word))
        return self._unique(points)

    @staticmethod
    def _unique(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
        unique: list[tuple[float, float]] = []
        seen: set[tuple[int, int]] = set()
        for point in points:
            key = (int(point[0]), int(point[1]))
            if key in seen:
                continue
            seen.add(key)
            unique.append(point)
        return unique

    def _near_caption_points(
        self,
        words: list[dict[str, Any]],
        figure: int,
    ) -> list[tuple[tuple[float, float], int]]:
        found: list[tuple[tuple[float, float], int]] = []
        for word in words:
            number = self._glued_figure(word["text"])
            if number is None:
                number = self._figure_token(word["text"])
            if number is None or number == figure:
                continue
            if not self._figure_matches(number, figure, near=True):
                continue
            if self._beside_prefix(words, word):
                found.append((self._center(word), number))
        return found

    def claimed_figures(self, words: list[dict[str, Any]]) -> set[int]:
        """Figure numbers printed beside a caption prefix."""
        return self._claimed_figures(words)

    def _claimed_figures(self, words: list[dict[str, Any]]) -> set[int]:
        claimed: set[int] = set()
        for word in words:
            number = self._glued_figure(word["text"])
            if number is None:
                number = self._figure_token(word["text"])
            if number is not None and self._beside_prefix(words, word):
                claimed.add(number)
        return claimed

    def _beside_prefix(self, words: list[dict[str, Any]], word: dict[str, Any]) -> bool:
        if self._glued_figure(word["text"]) is not None:
            return True
        for prefix in words:
            if not self._is_caption_prefix(prefix["text"]):
                continue
            if abs(prefix["top"] - word["top"]) > CAPTION_LINE_PX * 4:
                continue
            gap = word["left"] - (prefix["left"] + prefix["width"])
            if -8 <= gap <= CAPTION_GAP_PX * 2:
                return True
        return False

    def _caption_matches(
        self,
        words: list[dict[str, Any]],
        figure: int,
        *,
        near: bool,
    ) -> list[tuple[float, float]]:
        prefixes = [word for word in words if self._is_caption_prefix(word["text"])]
        matches: list[tuple[float, float]] = []
        for word in words:
            glued = self._glued_figure(word["text"])
            if self._figure_matches(glued, figure, near=near):
                matches.append(self._center(word))
                continue
            number = self._figure_token(word["text"])
            if not self._figure_matches(number, figure, near=near):
                continue
            center = self._center(word)
            for prefix in prefixes:
                if abs(prefix["top"] - word["top"]) > CAPTION_LINE_PX * 4:
                    continue
                gap = word["left"] - (prefix["left"] + prefix["width"])
                if -8 <= gap <= CAPTION_GAP_PX * 2:
                    matches.append(center)
                    break
        return matches

    @staticmethod
    def _figure_matches(found: int | None, figure: int, *, near: bool) -> bool:
        if found is None:
            return False
        if found == figure:
            return True
        if not near:
            return False
        left = str(found)
        right = str(figure)
        if len(left) != len(right):
            return False
        return sum(a != b for a, b in zip(left, right)) == CAPTION_DIGIT_MISREADS

    def axis_ticks(
        self,
        words: list[dict[str, Any]],
        corners: dict[str, tuple[float, float]],
        ticks: dict[str, list[float]],
    ) -> tuple[list[float], list[float]]:
        """Printed x and y tick values, in increasing pixel order."""
        words = HandbookAxisWords().signed(words)
        x_pairs = self._matched(
            words,
            ticks.get("bottom") or [],
            axis="x",
            edge=corners["bottomLeft"][1],
            start=corners["bottomLeft"][0],
            end=corners["bottomRight"][0],
        )
        x_values = [value for _pixel, value in x_pairs]
        y_ticks = ticks.get("left") or ticks.get("right") or []
        if x_values != sorted(x_values) or len(set(x_values)) != len(x_values):
            raise ValueError("x axis labels do not increase")
        y_pairs = self._matched(
            words,
            y_ticks,
            axis="y",
            edge=corners["bottomLeft"][0],
            start=corners["topLeft"][1],
            end=corners["bottomLeft"][1],
        )
        y_values = [value for _pixel, value in y_pairs]
        if y_values != sorted(y_values, reverse=True) or len(set(y_values)) != len(y_values):
            raise ValueError("y axis labels do not decrease")
        return x_values, y_values

    def axis_pairs(
        self,
        words: list[dict[str, Any]],
        corners: dict[str, tuple[float, float]],
        ticks: dict[str, list[float]],
    ) -> tuple[list[tuple[float, float]], list[tuple[float, float]]]:
        """Matched ``(pixel, value)`` pairs for both axes."""
        words = HandbookAxisWords().signed(words)
        self.axis_ticks(words, corners, ticks)
        x_pairs = self._matched(
            words,
            ticks.get("bottom") or [],
            axis="x",
            edge=corners["bottomLeft"][1],
            start=corners["bottomLeft"][0],
            end=corners["bottomRight"][0],
        )
        y_pairs = self._matched(
            words,
            ticks.get("left") or ticks.get("right") or [],
            axis="y",
            edge=corners["bottomLeft"][0],
            start=corners["topLeft"][1],
            end=corners["bottomLeft"][1],
        )
        return x_pairs, y_pairs

    def _matched(
        self,
        words: list[dict[str, Any]],
        pixels: list[float],
        *,
        axis: str,
        edge: float,
        start: float,
        end: float,
    ) -> list[tuple[float, float]]:
        if len(pixels) < MIN_AXIS_TICKS:
            raise ValueError(f"{axis} axis has fewer than {MIN_AXIS_TICKS} ticks")
        ordered = sorted(float(pixel) for pixel in pixels)
        spacing = float(np.median(np.diff(ordered))) if len(ordered) > 1 else AXIS_LABEL_BAND_PX
        window = max(24.0, spacing * TICK_MATCH_FRACTION)
        numbers = [word for word in words if self._number(word["text"]) is not None]
        paired = self._nearest_pairs(numbers, ordered, axis, edge, window, start, end)
        kept = self._consistent(paired)
        if len(kept) < MIN_AXIS_TICKS:
            raise ValueError(f"{axis} axis labels do not form a scale")
        return kept

    def _nearest_pairs(
        self,
        numbers: list[dict[str, Any]],
        pixels: list[float],
        axis: str,
        edge: float,
        window: float,
        start: float,
        end: float,
    ) -> list[tuple[float, float]]:
        """Assign each printed label to its nearest free tick."""
        ranked: list[tuple[float, float, int, float]] = []
        for pixel in pixels:
            for index, word in enumerate(numbers):
                value = self._number(word["text"])
                if value is None:
                    continue
                distance = self._label_distance(word, pixel, axis, edge, window, start, end)
                if distance is None:
                    continue
                ranked.append((distance, pixel, index, value))
        ranked.sort(key=lambda item: item[0])
        used_pixels: set[float] = set()
        used_labels: set[int] = set()
        paired: list[tuple[float, float]] = []
        for _distance, pixel, index, value in ranked:
            if pixel in used_pixels or index in used_labels:
                continue
            used_pixels.add(pixel)
            used_labels.add(index)
            paired.append((pixel, value))
        paired.sort(key=lambda item: item[0])
        return paired

    def _label_distance(
        self,
        word: dict[str, Any],
        pixel: float,
        axis: str,
        edge: float,
        window: float,
        start: float,
        end: float,
    ) -> float | None:
        cx, cy = self._center(word)
        if axis == "x":
            if cy < edge - 4 or cy > edge + AXIS_LABEL_BAND_PX:
                return None
            if cx < start - window or cx > end + window:
                return None
            distance = abs(cx - pixel)
        else:
            if cx > edge + 6 or cx < edge - AXIS_LABEL_SIDE_PX:
                return None
            if cy < start - window or cy > end + window:
                return None
            distance = abs(cy - pixel)
        if distance > window:
            return None
        return distance

    def _nearest_label(
        self,
        numbers: list[dict[str, Any]],
        used: set[int],
        pixel: float,
        axis: str,
        edge: float,
        window: float,
        start: float,
        end: float,
    ) -> tuple[int, float] | None:
        best: tuple[float, int, float] | None = None
        for index, word in enumerate(numbers):
            if index in used:
                continue
            value = self._number(word["text"])
            if value is None:
                continue
            cx, cy = self._center(word)
            if axis == "x":
                if cy < edge - 4 or cy > edge + AXIS_LABEL_BAND_PX:
                    continue
                if cx < start - window or cx > end + window:
                    continue
                distance = abs(cx - pixel)
            else:
                if cx > edge + 6 or cx < edge - AXIS_LABEL_SIDE_PX:
                    continue
                if cy < start - window or cy > end + window:
                    continue
                distance = abs(cy - pixel)
            if distance > window:
                continue
            if best is None or distance < best[0]:
                best = (distance, index, value)
        if best is None:
            return None
        return best[1], best[2]

    def _consistent(self, paired: list[tuple[float, float]]) -> list[tuple[float, float]]:
        kept = list(paired)
        while len(kept) >= MIN_AXIS_TICKS:
            pixels = np.array([pixel for pixel, _value in kept], float)
            values = np.array([value for _pixel, value in kept], float)
            slope, intercept = np.polyfit(pixels, values, 1)
            residuals = np.abs(slope * pixels + intercept - values)
            steps = np.abs(np.diff(values))
            step = float(np.median(steps)) if len(steps) else 1.0
            limit = max(step * SCALE_RESIDUAL_FRACTION, 0.6)
            worst = int(np.argmax(residuals))
            if float(residuals[worst]) <= limit and self._monotonic(kept):
                off_grid = self._off_grid_index(kept)
                if off_grid is None:
                    break
                del kept[off_grid]
                continue
            # A misread label on a full-width isotherm (e.g. −20 → 0) can sit
            # inside the residual limit and still break a strict scale.
            if float(residuals[worst]) <= limit:
                duplicate = self._duplicate_index(kept, residuals)
                if duplicate is not None:
                    del kept[duplicate]
                    continue
            del kept[worst]
        if len(kept) < MIN_AXIS_TICKS or not self._monotonic(kept):
            return []
        return kept

    @staticmethod
    def _monotonic(paired: list[tuple[float, float]]) -> bool:
        ordered = [value for _pixel, value in paired]
        return all(right < left for left, right in zip(ordered, ordered[1:])) or all(
            right > left for left, right in zip(ordered, ordered[1:])
        )

    @staticmethod
    def _duplicate_index(
        paired: list[tuple[float, float]],
        residuals: np.ndarray,
    ) -> int | None:
        """Index of the worse residual among an adjacent equal-value pair."""
        for index in range(len(paired) - 1):
            if paired[index][1] != paired[index + 1][1]:
                continue
            if float(residuals[index]) >= float(residuals[index + 1]):
                return index
            return index + 1
        return None

    @staticmethod
    def _off_grid_index(paired: list[tuple[float, float]]) -> int | None:
        """Drop OCR values that break the modal tick step (e.g. 65 vs 0/20/40/60)."""
        if len(paired) < 3:
            return None
        values = np.array([value for _pixel, value in paired], float)
        steps = np.abs(np.diff(values))
        positive = steps[steps > 0]
        if len(positive) == 0:
            return None
        modal = float(np.median(positive))
        if modal <= 0:
            return None
        limit = max(modal * SCALE_SPACING_FRACTION, 0.5)
        worst_index: int | None = None
        worst_error = 0.0
        for index, step in enumerate(steps):
            multiples = max(1, int(round(float(step) / modal)))
            error = abs(float(step) - multiples * modal)
            # Strict: OCR 65 after 0/20/40 has step 25 vs modal 20 (error == limit).
            if error < limit or error <= worst_error:
                continue
            worst_error = error
            left_error = abs(values[index] - round(values[index] / modal) * modal)
            right_error = abs(values[index + 1] - round(values[index + 1] / modal) * modal)
            worst_index = index if left_error >= right_error else index + 1
        return worst_index

    @staticmethod
    def _center(word: dict[str, Any]) -> tuple[float, float]:
        return (
            float(word["left"]) + float(word["width"]) / 2.0,
            float(word["top"]) + float(word["height"]) / 2.0,
        )

    @staticmethod
    def _is_caption_prefix(text: str) -> bool:
        token = text.strip().rstrip(".")
        return any(token.startswith(prefix) for prefix in CAPTION_PREFIXES)

    @staticmethod
    def _glued_figure(text: str) -> int | None:
        token = text.strip().replace(" ", "")
        for prefix in CAPTION_PREFIXES:
            if token.lower().startswith(prefix.lower()):
                rest = token[len(prefix) :].lstrip(".'`´")
                digits = "".join(ch for ch in rest if ch.isdigit())
                if digits and rest.replace(".", "").isdigit():
                    return int(digits)
        return None

    @staticmethod
    def _figure_token(text: str) -> int | None:
        token = text.strip().rstrip(".,")
        if not token.isdigit():
            return None
        return int(token)

    @staticmethod
    def number(text: str) -> float | None:
        return HandbookAxisNumber.parse(text)

    @staticmethod
    def _number(text: str) -> float | None:
        return HandbookAxisNumber.parse(text)
