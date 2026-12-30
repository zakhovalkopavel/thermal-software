"""htc_data.point_reader — One stored source row as a point with SI names."""

from __future__ import annotations

from typing import Any

PA_PER_BAR = 1.0e5
SIGNIFICANT_DIGITS = 6

COLUMNS: dict[str, tuple[str, float]] = {
    "wallSuperheatK": ("wallSuperheatK", 1.0),
    "deltaT_K": ("wallSuperheatK", 1.0),
    "deltaT_C": ("wallSuperheatK", 1.0),
    "deltaTminK": ("wallSuperheatK", 1.0),
    "deltaTMin_K": ("wallSuperheatK", 1.0),
    "surfaceTemperatureK": ("wallTemperatureK", 1.0),
    "minimumFilmBoilingTemperatureK": ("wallTemperatureK", 1.0),
    "heatFlux_W_m2": ("heatFlux_W_m2", 1.0),
    "qMin_W_m2": ("heatFlux_W_m2", 1.0),
    "alpha_W_m2K": ("alpha_W_m2K", 1.0),
    "pressurePa": ("pressurePa", 1.0),
    "pressureBar": ("pressurePa", PA_PER_BAR),
    "bulkSubcoolingK": ("bulkSubcoolingK", 1.0),
    "subcooling_K": ("bulkSubcoolingK", 1.0),
    "velocity_m_s": ("velocity_m_s", 1.0),
}


class PointReader:
    """Rename and scale the columns of one source row."""

    def __init__(self, extra: dict[str, str] | None = None) -> None:
        self._columns = {**COLUMNS, **{key: (name, 1.0) for key, name in (extra or {}).items()}}

    def read(self, row: dict[str, Any]) -> dict[str, Any]:
        """Return the known columns. A printed range becomes its middle and keeps its ends."""
        point: dict[str, Any] = {}
        for key, value in row.items():
            if key not in self._columns:
                continue
            name, factor = self._columns[key]
            if isinstance(value, dict):
                point[name] = self.rounded((value["min"] + value["max"]) / 2 * factor)
                if value["min"] != value["max"]:
                    point[f"{name}Range"] = [value["min"] * factor, value["max"] * factor]
            elif isinstance(value, (int, float)):
                point[name] = self.rounded(value * factor)
            else:
                point[name] = value
        return point

    @staticmethod
    def rounded(value: float) -> float:
        """Round to the stored number of significant digits."""
        return float(f"{value:.{SIGNIFICANT_DIGITS}g}")
