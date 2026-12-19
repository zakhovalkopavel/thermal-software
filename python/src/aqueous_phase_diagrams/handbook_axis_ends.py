"""Reject a linear axis fit when a frame-end label disagrees.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any

import numpy as np

from aqueous_phase_diagrams.constants.handbook_axes import AXIS_LABEL_BAND_PX
from aqueous_phase_diagrams.handbook_axis_number import HandbookAxisNumber


class HandbookAxisEnds:
    """Frame-end labels must lie on the fitted tick line."""

    def check(
        self,
        words: list[dict[str, Any]],
        corners: dict[str, tuple[float, float]],
        x_pairs: list[tuple[float, float]],
    ) -> None:
        if len(x_pairs) < 2:
            return
        slope, intercept = np.polyfit(
            [pixel for pixel, _value in x_pairs],
            [value for _pixel, value in x_pairs],
            1,
        )
        values = [value for _pixel, value in x_pairs]
        step = float(np.median(np.abs(np.diff(values))))
        limit = max(step, 0.6)
        low = min(values) - step - limit
        high = max(values) + step + limit
        bottom = corners["bottomLeft"][1]
        for end in (corners["bottomLeft"][0], corners["bottomRight"][0]):
            nearby = [value for value in self._nearby(words, end, bottom) if low <= value <= high]
            if nearby and all(abs((slope * end + intercept) - value) > limit for value in nearby):
                raise ValueError("x axis labels are not linear")

    def _nearby(self, words: list[dict[str, Any]], end: float, bottom: float) -> list[float]:
        found: list[float] = []
        for word in words:
            value = HandbookAxisNumber.parse(str(word["text"]))
            if value is None:
                continue
            cx = float(word["left"]) + float(word["width"]) / 2.0
            cy = float(word["top"]) + float(word["height"]) / 2.0
            if cy < bottom - 4 or cy > bottom + AXIS_LABEL_BAND_PX:
                continue
            if abs(cx - end) > 48:
                continue
            found.append(value)
        return found
