"""Match a printed plate label to a salt formula.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

from difflib import SequenceMatcher

from aqueous_phase_diagrams.constants.handbook_crop import SALT_LABEL_RATIO


class HandbookSaltMatch:
    """Score OCR words against one formula and name a different printed salt."""

    def score(self, words: list[str], formula: str) -> float:
        needle = self.fold(formula, formula)
        if not needle:
            return 0.0
        text = self.fold(" ".join(words), formula)
        cation = ""
        for ch in formula:
            if ch.isalpha():
                cation += ch
            elif cation:
                break
        cation = self.fold(cation, formula)
        if len(cation) >= 2 and cation not in text:
            return 0.0
        best = 0.0
        for word in words:
            folded = self.fold(word, formula)
            if not folded:
                continue
            best = max(best, SequenceMatcher(None, needle, folded).ratio())
        return best

    def mentions(self, words: list[str], formula: str) -> bool:
        return self.score(words, formula) >= SALT_LABEL_RATIO

    def other_formula(self, words: list[str], formula: str, formulas: list[str]) -> str | None:
        """Another formula printed on the crop when this salt is absent."""
        if self.mentions(words, formula):
            return None
        best: tuple[float, str] | None = None
        for other in formulas:
            if other == formula:
                continue
            score = self.score(words, other)
            if score < SALT_LABEL_RATIO:
                continue
            if best is None or score > best[0]:
                best = (score, other)
        if best is None:
            return None
        return best[1]

    @staticmethod
    def fold(text: str, formula: str) -> str:
        folded = text.upper()
        if "2" in formula:
            folded = folded.replace("Y", "2").replace("Z", "2")
        if "3" in formula and "S" not in formula.upper():
            folded = folded.replace("S", "3")
        folded = folded.replace("I", "L").replace("1", "L").replace("0", "O")
        return "".join(ch for ch in folded if ch.isalnum())
