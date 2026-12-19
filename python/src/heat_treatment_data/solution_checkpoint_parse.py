"""
heat_treatment_data.solution_checkpoint_parse — printed formula results.

A checkpoint needs two temperatures for one composition. One printed
example is not stored. The rest of a calculated table is not copied.

Refs:
  docs/AUTHOR_CHECKPOINT_TESTS.md
  [104] AseyevMethods2001
"""

from __future__ import annotations

import re

from heat_treatment_data.solution_ocr_text import SolutionOcrText

_POINT = re.compile(
    r"t\s*=\s*([0-9]+(?:\.[0-9]+)?)\s*°?\s*C[^\n]{0,120}?=\s*([0-9]+(?:\.[0-9]+)?)",
    re.I,
)
_EQUATION = re.compile(r"\(([0-9]+\.[0-9]+)\)")
_SALT = re.compile(r"\b([A-Z(][A-Za-z0-9()]{2,})\b")


class SolutionCheckpointParse:
    """Keep a case only when the page prints two temperatures."""

    @staticmethod
    def parse_page(page: int, text: str, topic: str) -> dict:
        formula = _formula(text)
        equation = _EQUATION.search(text)
        points = [
            {"celsius": float(match.group(1)), "value": float(match.group(2))}
            for match in _POINT.finditer(text)
        ]
        temperatures = {point["celsius"] for point in points}
        if formula is None or equation is None or len(temperatures) < 2:
            return {
                "cases": [],
                "gap": {
                    "page": page,
                    "topic": topic,
                    "reason": "fewer than two printed temperatures for one composition",
                },
            }
        kept = []
        seen: set[float] = set()
        for point in points:
            if point["celsius"] in seen:
                continue
            seen.add(point["celsius"])
            kept.append(point)
            if len(kept) == 2:
                break
        return {
            "cases": [{
                "page": page,
                "topic": topic,
                "formula": formula,
                "equation": equation.group(1),
                "points": kept,
            }],
            "gap": None,
        }


def _formula(text: str) -> str | None:
    for match in _SALT.finditer(text):
        formula = SolutionOcrText.formula(match.group(1))
        if formula is not None:
            return formula
    return None
