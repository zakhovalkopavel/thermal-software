"""Join a split minus sign to the axis number beside it.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from typing import Any

_MINUS = {"-", "−", "–", "—"}
_LINE_PX = 10.0
_GAP_PX = 18.0


class HandbookAxisWords:
    """Axis OCR tokens, including a minus written as its own word."""

    def signed(self, words: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Return words with each lone minus joined to the number on its right."""
        used: set[int] = set()
        joined: list[dict[str, Any]] = []
        for index, word in enumerate(words):
            if index in used or not self._minus(word):
                continue
            partner = self._partner(words, index, used)
            if partner is None:
                continue
            used.add(index)
            used.add(partner)
            joined.append(self._join(word, words[partner]))
        kept = [word for index, word in enumerate(words) if index not in used]
        return kept + joined

    def _partner(self, words: list[dict[str, Any]], index: int, used: set[int]) -> int | None:
        minus = words[index]
        mx = float(minus["left"]) + float(minus["width"])
        my = float(minus["top"]) + float(minus["height"]) / 2.0
        best: tuple[float, int] | None = None
        for other, word in enumerate(words):
            if other == index or other in used or self._minus(word):
                continue
            text = str(word["text"]).strip()
            if not text or not text[0].isdigit():
                continue
            cy = float(word["top"]) + float(word["height"]) / 2.0
            if abs(cy - my) > _LINE_PX:
                continue
            gap = float(word["left"]) - mx
            if gap < -2.0 or gap > _GAP_PX:
                continue
            if best is None or gap < best[0]:
                best = (gap, other)
        return None if best is None else best[1]

    @staticmethod
    def _minus(word: dict[str, Any]) -> bool:
        return str(word.get("text") or "").strip() in _MINUS

    @staticmethod
    def _join(minus: dict[str, Any], number: dict[str, Any]) -> dict[str, Any]:
        left = float(minus["left"])
        right = float(number["left"]) + float(number["width"])
        top = min(float(minus["top"]), float(number["top"]))
        bottom = max(
            float(minus["top"]) + float(minus["height"]),
            float(number["top"]) + float(number["height"]),
        )
        return {
            "text": "-" + str(number["text"]).strip(),
            "left": left,
            "top": top,
            "width": right - left,
            "height": bottom - top,
        }
