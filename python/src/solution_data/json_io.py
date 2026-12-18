"""JSON read/write helpers for solution-data.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class JsonIo:
    """Load and dump UTF-8 JSON with stable formatting."""

    @staticmethod
    def load(path: Path) -> Any:
        return json.loads(path.read_text(encoding="utf-8"))

    @staticmethod
    def dump(path: Path, obj: Any) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(obj, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
