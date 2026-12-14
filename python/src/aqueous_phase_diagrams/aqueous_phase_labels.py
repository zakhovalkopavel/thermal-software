"""Name freezing segments from the printed solid labels on the crop.

Tesseract locates the label boxes. The stored name uses the handbook
Surya wording when that plate dump names the same label.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import re
from typing import Any

from aqueous_phase_diagrams.constants.aqueous_curves import LABEL_NEAR_PX
from aqueous_phase_diagrams.handbook_salt_match import HandbookSaltMatch

_HYDRATE = re.compile(r"H\s*2\s*O|H2O|·|\.", re.I)


class AqueousPhaseLabels:
    """Solid phase printed beside one freezing segment."""

    def __init__(self) -> None:
        self._salts = HandbookSaltMatch()

    def name(
        self,
        segment: list[tuple[float, float]],
        words: list[dict[str, Any]],
        *,
        formula: str,
        surya_text: str,
        first: bool,
        last: bool,
    ) -> tuple[str, bool]:
        """Phase name and whether a printed label was read."""
        if first and self._leaves_water_axis(segment):
            return "ice", True
        label = self._nearest(segment, words, formula)
        if label is None:
            if last:
                return formula, False
            return "solid", False
        return self._stored(label, surya_text, formula), True

    def _leaves_water_axis(self, segment: list[tuple[float, float]]) -> bool:
        if len(segment) < 2:
            return False
        return segment[-1][1] > segment[0][1]

    def _nearest(
        self,
        segment: list[tuple[float, float]],
        words: list[dict[str, Any]],
        formula: str,
    ) -> str | None:
        mid = segment[len(segment) // 2]
        best: tuple[float, str] | None = None
        for word in words:
            text = str(word["text"]).strip()
            if not self._phase_word(text, formula):
                continue
            cx = float(word["left"]) + float(word["width"]) / 2.0
            cy = float(word["top"]) + float(word["height"]) / 2.0
            distance = ((cx - mid[0]) ** 2 + (cy - mid[1]) ** 2) ** 0.5
            if distance > LABEL_NEAR_PX:
                continue
            if best is None or distance < best[0]:
                best = (distance, text)
        return None if best is None else best[1]

    def _phase_word(self, text: str, formula: str) -> bool:
        if text.lower() in {"ice", "лёд", "лед"}:
            return True
        if self._salts.mentions([text], formula):
            return True
        return bool(_HYDRATE.search(text)) and any(ch.isalpha() for ch in text)

    def _stored(self, label: str, surya_text: str, formula: str) -> str:
        folded = self._salts.fold(label, formula)
        for token in re.findall(r"[A-Za-zΑ-ωα-ω0-9·.\-]+", surya_text):
            if self._salts.fold(token, formula) == folded:
                return token.replace(".", "·")
        cleaned = label.replace(".", "·")
        if cleaned.lower() in {"ice", "лёд", "лед"}:
            return "ice"
        return cleaned
