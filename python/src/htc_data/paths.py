"""htc_data.paths — Input and output locations of the htc-data build."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class HtcDataPaths:
    """Folders and files used by one build."""

    shared: Path

    @staticmethod
    def default() -> "HtcDataPaths":
        """Return the nearest ``shared`` folder above this file or the working folder."""
        for base in (Path.cwd(), *Path(__file__).resolve().parents):
            if (base / "shared" / "sources" / "htc-data-map.json").exists():
                return HtcDataPaths(base / "shared")
        raise FileNotFoundError("shared/sources/htc-data-map.json not found")

    @property
    def table_map(self) -> Path:
        return self.shared / "sources" / "htc-data-map.json"

    @property
    def source(self) -> Path:
        return self.shared / "processed" / "heat-transfer"

    @property
    def compound_index(self) -> Path:
        return self.shared / "processed" / "compound-data" / "index.json"

    @property
    def output(self) -> Path:
        return self.shared / "processed" / "htc-data"
