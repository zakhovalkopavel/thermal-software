"""
htc_figure_reads.htc_figure_config_loader — Load an HTC figure config and check RefKey.

Refs
----
  Config ``ref`` is a RefKey of the work that prints the figure.
"""

from __future__ import annotations

from pathlib import Path

from references import RefKey
from source_extract.diagrams.markers.marker_plot_config import MarkerPlotConfig
from source_extract.diagrams.markers.marker_plot_config_loader import MarkerPlotConfigLoader


class HtcFigureConfigLoader:
    """Read a marker-plot config and reject an unknown literature key."""

    def load(self, path: Path) -> MarkerPlotConfig:
        config = MarkerPlotConfigLoader().load(path)
        RefKey(config.ref_key)
        return config
