"""Read one printed number beside each detected axis tick.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any

import numpy as np
from PIL import Image

from aqueous_phase_diagrams.constants.handbook_axes import (
    AXIS_LABEL_BAND_PX,
    AXIS_LABEL_SIDE_PX,
    STRIP_OCR_SCALE,
)
from aqueous_phase_diagrams.handbook_axis_labels import HandbookAxisLabels

_TICK_OCR = "--psm 7 -c tessedit_char_whitelist=0123456789.,-−×xX*"


class HandbookTickOcr:
    """Digit OCR of the label window at each tick."""

    def __init__(self, labels: HandbookAxisLabels | None = None) -> None:
        self._labels = labels or HandbookAxisLabels()

    def strip_words(
        self,
        image: np.ndarray,
        corners: dict[str, tuple[float, float]],
        ticks: dict[str, list[float]],
    ) -> list[dict[str, Any]]:
        """OCR the bottom label strip and split a merged pair such as 1020."""
        import pytesseract

        picture = Image.fromarray(image).convert("L")
        left = int(corners["bottomLeft"][0])
        right = int(corners["bottomRight"][0])
        bottom = int(corners["bottomLeft"][1])
        x0 = max(0, left - 12)
        y0 = min(picture.height - 1, bottom + 2)
        x1 = min(picture.width, right + 16)
        y1 = min(picture.height, bottom + AXIS_LABEL_BAND_PX)
        crop = picture.crop((x0, y0, x1, y1))
        scale = STRIP_OCR_SCALE
        crop = crop.resize((crop.width * scale, crop.height * scale), Image.Resampling.LANCZOS)
        data = pytesseract.image_to_data(
            crop,
            config="--psm 7 -c tessedit_char_whitelist=0123456789.,-−×xX*",
            output_type=pytesseract.Output.DICT,
        )
        x_ticks = sorted(float(pixel) for pixel in ticks.get("bottom") or [])
        found: list[dict[str, Any]] = []
        for index, text in enumerate(data["text"]):
            token = str(text).strip()
            if not token:
                continue
            word = {
                "text": token,
                "left": x0 + float(data["left"][index]) / scale,
                "top": y0 + float(data["top"][index]) / scale,
                "width": float(data["width"][index]) / scale,
                "height": float(data["height"][index]) / scale,
            }
            found.extend(self._split(word, x_ticks))
        return found

    def _split(self, word: dict[str, Any], ticks: list[float]) -> list[dict[str, Any]]:
        token = str(word["text"])
        if not token.isdigit() or len(token) != 4:
            return [word]
        left = float(word["left"])
        right = left + float(word["width"])
        under = [pixel for pixel in ticks if left - 8 <= pixel <= right + 8]
        if len(under) != 2:
            return [word]
        half = float(word["width"]) / 2.0
        return [
            {**word, "text": token[:2], "width": half},
            {**word, "text": token[2:], "left": left + half, "width": half},
        ]

    def words(
        self,
        image: np.ndarray,
        corners: dict[str, tuple[float, float]],
        ticks: dict[str, list[float]],
    ) -> list[dict[str, Any]]:
        picture = Image.fromarray(image).convert("L")
        found: list[dict[str, Any]] = []
        bottom = corners["bottomLeft"][1]
        left = corners["bottomLeft"][0]
        x_ticks = sorted(float(pixel) for pixel in ticks.get("bottom") or [])
        y_ticks = self._unique(
            sorted(float(pixel) for pixel in (ticks.get("left") or ticks.get("right") or []))
        )
        for pixel in x_ticks:
            text = self._read(picture, self._window(pixel, x_ticks, "x", bottom, picture.size))
            if self._labels.number(text) is None:
                continue
            found.append(self._mark(text, pixel, bottom + 18))
        for pixel in y_ticks:
            text = self._read(picture, self._window(pixel, y_ticks, "y", left, picture.size))
            if self._labels.number(text) is None:
                continue
            found.append(self._mark(text, left - 24, pixel))
        return found

    def _window(
        self,
        pixel: float,
        ticks: list[float],
        along: str,
        edge: float,
        image_size: tuple[int, int],
    ) -> tuple[int, int, int, int]:
        width, height = image_size
        spacing = float(np.median(np.diff(ticks))) if len(ticks) > 1 else 40.0
        half = max(16.0, spacing * 0.42)
        if along == "x":
            return (
                max(0, int(pixel - half)),
                min(height - 1, int(edge + 2)),
                min(width, int(pixel + half)),
                min(height, int(edge + AXIS_LABEL_BAND_PX)),
            )
        return (
            max(0, int(edge - AXIS_LABEL_SIDE_PX)),
            max(0, int(pixel - half)),
            max(1, int(edge - 2)),
            min(height, int(pixel + half)),
        )

    @staticmethod
    def _read(picture: Image.Image, box: tuple[int, int, int, int]) -> str:
        import pytesseract

        x0, y0, x1, y1 = box
        if x1 - x0 < 6 or y1 - y0 < 6:
            return ""
        crop = picture.crop((x0, y0, x1, y1))
        crop = crop.resize((crop.width * 4, crop.height * 4), Image.Resampling.LANCZOS)
        text = pytesseract.image_to_string(crop, config=_TICK_OCR)
        return " ".join(text.split())

    @staticmethod
    def _unique(pixels: list[float]) -> list[float]:
        kept: list[float] = []
        for pixel in pixels:
            if kept and abs(pixel - kept[-1]) <= 3.0:
                kept[-1] = (kept[-1] + pixel) / 2.0
                continue
            kept.append(pixel)
        return kept

    @staticmethod
    def _mark(text: str, cx: float, cy: float) -> dict[str, Any]:
        return {"text": text, "left": cx - 8, "top": cy - 6, "width": 16, "height": 12}
