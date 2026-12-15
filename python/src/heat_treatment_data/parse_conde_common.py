"""Shared helpers for Conde 2014 OCR → correlation records.

Refs:
  [92] Conde2014
"""

from __future__ import annotations

import re
from pathlib import Path

from references import RefKey

REF = RefKey.Conde2014.value
_PLAIN_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?")
_SCI = re.compile(
    r"([-+]?\d+(?:\.\d+)?)\s*(?:\\times|×|x)\s*10\^\{?(-?\d+)\}?",
    re.I,
)


def read_page(ocr_dir: Path, page: int) -> str:
    path = ocr_dir / f"page-{page:04d}.txt"
    if not path.is_file():
        raise FileNotFoundError(f"missing Conde OCR dump: {path}")
    return path.read_text(encoding="utf-8")


def collapse_conde_spaces(line: str) -> str:
    """Join Conde digit groups (``0.540 966`` → ``0.540966``, ``723 692.261`` → ``723692.261``).

    A spaced group after a decimal is joined only when it is not the integer part of
    the next decimal (``(?!\\.)`` after the group).
    """
    text = line
    while True:
        nxt = re.sub(r"(\.\d+)\s+(\d{1,3})\b(?!\.)", r"\1\2", text)
        if nxt == text:
            break
        text = nxt
    while True:
        nxt = re.sub(r"(\d)\s+(\d{3})\.", r"\1\2.", text)
        if nxt == text:
            break
        text = nxt
    return text


def spaced_floats(line: str) -> list[float]:
    collapsed = collapse_conde_spaces(line)
    return [float(m.group(0)) for m in _PLAIN_NUM.finditer(collapsed)]


def sci_pair(line: str) -> tuple[float, float] | None:
    matches = list(_SCI.finditer(collapse_conde_spaces(line)))
    if len(matches) < 2:
        return None
    return (
        float(matches[0].group(1)) * (10 ** int(matches[0].group(2))),
        float(matches[1].group(1)) * (10 ** int(matches[1].group(2))),
    )


def correlation_record(
    *,
    record_id: str,
    solute: str,
    property_name: str,
    equation: str,
    coefficients: dict,
    page: int,
    units: dict[str, str],
    valid_range: dict[str, float],
    auxiliaries: dict | None = None,
) -> dict:
    doc: dict = {
        "format": {"id": "solution-property-correlation", "version": 1},
        "id": record_id,
        "solute": solute,
        "property": property_name,
        "equation": equation,
        "coefficients": coefficients,
        "validRange": valid_range,
        "units": units,
        "confidence": "fitted",
        "basis": {"ref": REF, "page": page},
    }
    if auxiliaries:
        doc["auxiliaries"] = auxiliaries
    return doc
