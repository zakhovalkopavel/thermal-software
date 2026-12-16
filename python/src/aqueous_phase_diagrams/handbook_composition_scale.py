"""Keep a water–salt composition scale inside 0–100 wt%.

A glued or clipped OCR token (405066, or 0 where the tick reads 20) must not
set the mass-% axis. Reads of the same tick are merged, and a point that
still falls outside the axis is the caller's to place on 0% or 100%.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import numpy as np

_LOW_WT = 0.0
_HIGH_WT = 100.0
_SAME_TICK_PX = 8.0
_EVEN_GAP = 0.15
_STEP_FRACTION = 0.25


class HandbookCompositionScale:
    """One increasing composition scale from several OCR reads."""

    def choose(self, reads: list[list[tuple[float, float]]]) -> list[tuple[float, float]]:
        """``(pixel, wt%)`` pairs. The first read wins a tie."""
        picked = self._increasing(self._pick(self._group(reads)))
        return self._increasing(self._repair(picked))

    def _group(self, reads: list[list[tuple[float, float]]]) -> list[tuple[float, list[float]]]:
        buckets: list[tuple[float, list[float]]] = []
        for read in reads:
            for pixel, value in read:
                number = float(value)
                if number < _LOW_WT or number > _HIGH_WT:
                    continue
                match = next(
                    (index for index, (centre, _values) in enumerate(buckets) if abs(centre - pixel) <= _SAME_TICK_PX),
                    None,
                )
                if match is None:
                    buckets.append((float(pixel), [number]))
                    continue
                centre, values = buckets[match]
                buckets[match] = ((centre + float(pixel)) / 2.0, [*values, number])
        buckets.sort(key=lambda item: item[0])
        return buckets

    def _pick(self, groups: list[tuple[float, list[float]]]) -> list[tuple[float, float]]:
        fixed: list[tuple[float, float]] = []
        pending: list[tuple[float, list[float]]] = []
        for pixel, values in groups:
            preferred = self._prefer(values)
            if len(preferred) == 1:
                fixed.append((pixel, preferred[0]))
            elif preferred:
                pending.append((pixel, preferred))
        chosen = list(fixed)
        for pixel, values in pending:
            guess = self._predict(pixel, fixed)
            if guess is None:
                chosen.append((pixel, values[0]))
                continue
            chosen.append((pixel, min(values, key=lambda value: abs(value - guess))))
        chosen.sort(key=lambda item: item[0])
        return chosen

    def _prefer(self, values: list[float]) -> list[float]:
        unique: list[float] = []
        for value in values:
            if any(abs(value - kept) <= 0.05 for kept in unique):
                continue
            unique.append(value)
        texts = [self._digits(value) for value in unique]
        kept = [
            value
            for value, digits in zip(unique, texts)
            if not any(len(other) > len(digits) and other.endswith(digits) for other in texts)
        ]
        return kept or unique

    def _predict(self, pixel: float, fixed: list[tuple[float, float]]) -> float | None:
        if len(fixed) < 2:
            return None
        slope, intercept = np.polyfit(
            [item[0] for item in fixed],
            [item[1] for item in fixed],
            1,
        )
        return float(slope * pixel + intercept)

    def _repair(self, pairs: list[tuple[float, float]]) -> list[tuple[float, float]]:
        """Replace a misread on evenly spaced ticks (2 where the step is 20)."""
        if len(pairs) < 3:
            return pairs
        pixels = [pixel for pixel, _value in pairs]
        values = [value for _pixel, value in pairs]
        gaps = [right - left for left, right in zip(pixels, pixels[1:])]
        modal_gap = float(np.median(gaps))
        if modal_gap <= 0 or any(abs(gap - modal_gap) > modal_gap * _EVEN_GAP for gap in gaps):
            return pairs
        steps = [right - left for left, right in zip(values, values[1:])]
        positive = [abs(step) for step in steps if abs(step) > 0.4]
        if len(positive) < 2:
            return pairs
        modal_step = float(np.median(positive))
        limit = max(modal_step * _STEP_FRACTION, 0.6)
        repaired = list(values)
        for index, step in enumerate(steps):
            pixel_multiple = max(1, int(round(gaps[index] / modal_gap)))
            value_multiple = max(1, int(round(abs(step) / modal_step)))
            if pixel_multiple == value_multiple and abs(abs(step) - value_multiple * modal_step) <= limit:
                continue
            target = pixel_multiple * modal_step
            if index < len(steps) - 1 and abs(steps[index + 1] - modal_step) <= limit:
                repaired[index] = repaired[index + 1] - target
            else:
                repaired[index + 1] = repaired[index] + target
        updated = [
            (pixel, float(round(value, 1)))
            for pixel, value in zip(pixels, repaired)
            if _LOW_WT <= value <= _HIGH_WT
        ]
        if len(updated) < 2 or not self._is_increasing(updated):
            return pairs
        return updated

    def _increasing(self, pairs: list[tuple[float, float]]) -> list[tuple[float, float]]:
        kept = sorted(pairs, key=lambda item: item[0])
        while len(kept) >= 2 and not self._is_increasing(kept):
            if len(kept) < 3:
                return [kept[0]] if kept[1][1] <= kept[0][1] else kept
            index = next(i for i in range(len(kept) - 1) if kept[i + 1][1] <= kept[i][1])
            del kept[self._worse(kept, index)]
        return kept

    def _worse(self, pairs: list[tuple[float, float]], index: int) -> int:
        def residual(skip: int) -> float:
            rest = [item for item_index, item in enumerate(pairs) if item_index != skip]
            slope, intercept = np.polyfit([item[0] for item in rest], [item[1] for item in rest], 1)
            pixel, value = pairs[skip]
            return abs(float(slope * pixel + intercept) - value)

        if residual(index) >= residual(index + 1):
            return index
        return index + 1

    @staticmethod
    def _is_increasing(pairs: list[tuple[float, float]]) -> bool:
        values = [value for _pixel, value in pairs]
        return all(right > left for left, right in zip(values, values[1:]))

    @staticmethod
    def _digits(value: float) -> str:
        number = float(value)
        if number.is_integer():
            return str(int(abs(number)))
        return str(abs(number))
