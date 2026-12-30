"""htc_data.point_completer — Derive superheat, flux and HTC from each other."""

from __future__ import annotations

from typing import Any

from htc_data.point_reader import PointReader


class PointCompleter:
    """Fill the missing one of superheat, flux and HTC. HTC divides by wall minus bath."""

    def complete(self, point: dict[str, Any], conditions: dict[str, Any]) -> dict[str, Any]:
        """Return the point with derived values listed under ``derived``."""
        result = dict(point)
        derived: list[str] = []
        subcooling = result.get("bulkSubcoolingK", self._subcooling(conditions))
        saturation = conditions.get("saturationK")
        if "wallSuperheatK" not in result and "wallTemperatureK" in result and saturation:
            self._put(result, derived, "wallSuperheatK", result["wallTemperatureK"] - saturation)
        flux = result.get("heatFlux_W_m2", conditions.get("heatFlux_W_m2"))
        if conditions.get("alphaReference") == "saturation" and "alpha_W_m2K" in result and flux:
            self._put(result, derived, "wallSuperheatK", flux / result.pop("alpha_W_m2K"))
            if "heatFlux_W_m2" not in result:
                result["heatFlux_W_m2"] = flux
        if "wallSuperheatK" not in result and subcooling is not None and flux and result.get("alpha_W_m2K"):
            self._put(result, derived, "wallSuperheatK", flux / result["alpha_W_m2K"] - max(0.0, subcooling))
        superheat = result.get("wallSuperheatK")
        if superheat is not None and subcooling is not None:
            difference = superheat + max(0.0, subcooling)
            if difference > 0 and "alpha_W_m2K" not in result and "heatFlux_W_m2" in result:
                self._put(result, derived, "alpha_W_m2K", result["heatFlux_W_m2"] / difference)
            elif difference > 0 and "heatFlux_W_m2" not in result and "alpha_W_m2K" in result:
                self._put(result, derived, "heatFlux_W_m2", result["alpha_W_m2K"] * difference)
        if derived:
            result["derived"] = derived
        return result

    @staticmethod
    def _subcooling(conditions: dict[str, Any]) -> float | None:
        if "bulkSubcoolingK" in conditions:
            return conditions["bulkSubcoolingK"]
        if "bathTemperatureK" in conditions and "saturationK" in conditions:
            return conditions["saturationK"] - conditions["bathTemperatureK"]
        return None

    @staticmethod
    def _put(result: dict[str, Any], derived: list[str], name: str, value: float) -> None:
        result[name] = PointReader.rounded(value)
        derived.append(name)
