"""Map solution property identifiers to kebab-case folder names.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

import re


class PropertyNames:
    """Convert camelCase / free-form property ids to kebab-case paths."""

    _CAMEL = re.compile(r"([a-z0-9])([A-Z])")

    @staticmethod
    def to_kebab(property_id: str) -> str:
        text = property_id.strip().replace("_", "-").replace(" ", "-")
        text = PropertyNames._CAMEL.sub(r"\1-\2", text)
        return text.lower()
