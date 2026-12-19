"""Draft and crop ids for primary and sibling handbook plates.

Primary atmospheric plate keeps ``Salt-H2O``. Sibling figures use
``Salt-H2O-fN``.

Refs: docs/REFERENCES.md  [91] RussianPhaseEquilibriaHandbook
"""

from __future__ import annotations

import re

_SIBLING = re.compile(r"^(?P<base>.+)-f(?P<figure>\d+)$")


class HandbookPlateDraft:
    """Map salt system ids to per-figure draft stems."""

    @staticmethod
    def primary_id(system_id: str) -> str:
        match = _SIBLING.match(system_id)
        return match.group("base") if match else system_id

    @staticmethod
    def draft_id(system_id: str, figure: int, *, primary: bool) -> str:
        base = HandbookPlateDraft.primary_id(system_id)
        if primary:
            return base
        return f"{base}-f{int(figure)}"

    @staticmethod
    def figure_number(draft_id: str) -> int | None:
        match = _SIBLING.match(draft_id)
        return int(match.group("figure")) if match else None

    @staticmethod
    def is_sibling(draft_id: str) -> bool:
        return _SIBLING.match(draft_id) is not None

    @staticmethod
    def plate_label(*, figure: int, plate_role: str) -> str:
        role = {
            "atmospheric": "Atm.",
            "closedVolume": "Closed",
            "detail": "Detail",
        }.get(plate_role, plate_role)
        return f"Fig. {int(figure)} · {role}"
