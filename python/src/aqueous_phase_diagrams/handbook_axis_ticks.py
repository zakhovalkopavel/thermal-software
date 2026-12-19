"""Merge side ticks and keep the even handbook temperature scale.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any, Callable

import numpy as np

from aqueous_phase_diagrams.constants.handbook_axes import (
    AXIS_LABEL_BAND_PX,
    MIN_AXIS_TICKS,
    SCALE_PIXEL_RESIDUAL_PX,
    SCALE_SPACING_FRACTION,
    TICK_GAP_FRACTION,
    TICK_GAP_MULTIPLE,
)
from source_extract.diagrams.models.frame import Frame

_MERGE_PX = 2.5
NumberParse = Callable[[str], float | None]


class HandbookAxisTicks:
    """Left and right ticks on one temperature scale."""

    def merged(
        self,
        ticks: dict[str, list[float]],
        frame: Frame,
        corners: dict[str, tuple[float, float]],
    ) -> list[float]:
        """Left ticks plus right ticks moved onto the left edge."""
        run = corners["bottomRight"][0] - corners["bottomLeft"][0]
        shift = frame.bottom[1] * run
        left = [float(pixel) for pixel in ticks.get("left") or []]
        right = [float(pixel) - shift for pixel in ticks.get("right") or []]
        merged: list[float] = []
        used: set[int] = set()
        for pixel in left:
            partner = min(range(len(right)), key=lambda i: abs(right[i] - pixel), default=None)
            if partner is not None and abs(right[partner] - pixel) <= _MERGE_PX:
                merged.append((pixel + right[partner]) / 2.0)
                used.add(partner)
            else:
                merged.append(pixel)
        merged.extend(pixel for index, pixel in enumerate(right) if index not in used)
        return sorted(merged)

    def along_x(
        self,
        ticks: dict[str, list[float]],
        corners: dict[str, tuple[float, float]],
        words: list[dict[str, Any]],
        parse: NumberParse,
    ) -> list[float]:
        """Composition ticks: bottom edge, else printed labels, else top edge.

        Labels beat top ticks when the bottom edge has no marks: OCR centres
        align with the printed numbers, so a misread top match (e.g. 65 for 60)
        does not own the scale.
        """
        bottom = [float(pixel) for pixel in ticks.get("bottom") or []]
        if len(bottom) >= MIN_AXIS_TICKS:
            return bottom
        labels = self._label_x(corners, words, parse)
        if len(labels) >= MIN_AXIS_TICKS:
            return labels
        top = [float(pixel) for pixel in ticks.get("top") or []]
        if len(top) >= MIN_AXIS_TICKS:
            return top
        return labels

    def _label_x(
        self,
        corners: dict[str, tuple[float, float]],
        words: list[dict[str, Any]],
        parse: NumberParse,
    ) -> list[float]:
        """X centres of numbers printed under the bottom frame edge."""
        edge = corners["bottomLeft"][1]
        start = corners["bottomLeft"][0]
        end = corners["bottomRight"][0]
        found: list[float] = []
        for word in words:
            if parse(str(word["text"])) is None:
                continue
            cx = float(word["left"]) + float(word["width"]) / 2.0
            cy = float(word["top"]) + float(word["height"]) / 2.0
            if cy < edge - 4 or cy > edge + AXIS_LABEL_BAND_PX:
                continue
            if cx < start - 24 or cx > end + 24:
                continue
            found.append(cx)
        return sorted(found)

    def even(self, pixels: list[float]) -> list[float]:
        """Drop a tick whose neighbour gap is far from the modal spacing."""
        ordered = sorted(float(pixel) for pixel in pixels)
        if len(ordered) < 3:
            return ordered
        gaps = np.diff(ordered)
        modal = float(np.median(gaps))
        if modal <= 0:
            return ordered
        keep = [True] * len(ordered)
        for index in range(1, len(ordered) - 1):
            left = float(gaps[index - 1]) / modal
            right = float(gaps[index]) / modal
            if left < TICK_GAP_FRACTION and right < TICK_GAP_FRACTION:
                keep[index] = False
        kept = [pixel for pixel, flag in zip(ordered, keep) if flag]
        if len(kept) >= MIN_AXIS_TICKS:
            return kept
        return ordered

    def consistent(self, pairs: list[tuple[float, float]]) -> list[tuple[float, float]]:
        """Drop a pair whose pixel leaves the straight temperature line."""
        kept = sorted(pairs, key=lambda item: item[0])
        while len(kept) >= MIN_AXIS_TICKS:
            pixels = np.array([pixel for pixel, _value in kept], float)
            values = np.array([value for _pixel, value in kept], float)
            fit = np.polyfit(values, pixels, 1)
            residuals = np.abs(pixels - np.polyval(fit, values))
            worst = int(np.argmax(residuals))
            if float(residuals[worst]) <= SCALE_PIXEL_RESIDUAL_PX:
                break
            del kept[worst]
        return self._spacing(kept)

    def _spacing(self, pairs: list[tuple[float, float]]) -> list[tuple[float, float]]:
        if len(pairs) < 3:
            return pairs
        rates: list[float] = []
        for (p0, t0), (p1, t1) in zip(pairs, pairs[1:]):
            step = abs(t1 - t0)
            if step > 0:
                rates.append(abs(p1 - p0) / step)
        if not rates:
            return pairs
        modal = float(np.median(rates))
        kept = list(pairs)
        changed = True
        while changed and len(kept) >= MIN_AXIS_TICKS:
            changed = False
            for index in range(len(kept) - 1):
                step = abs(kept[index + 1][1] - kept[index][1])
                if step <= 0:
                    continue
                rate = abs(kept[index + 1][0] - kept[index][0]) / step
                multiple = rate / modal
                nearest = max(1, int(round(multiple)))
                if abs(multiple - nearest) / nearest <= SCALE_SPACING_FRACTION:
                    continue
                drop = len(kept) - 1 if index == len(kept) - 2 else index
                del kept[drop]
                changed = True
                break
        return kept
