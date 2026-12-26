"""
htc_figure_reads — HTC adapter for boiling heat-flux and HTC marker plots.

Generic marker-plot reading lives in ``source_extract.diagrams.markers``.
This adapter checks the literature key, keeps working files under the HTC
report folder, and never writes ``shared/processed/heat-transfer/``.

Spec
----
  docs/scripts/HTC_FIGURE_READS.md
  docs/plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md
"""

from __future__ import annotations

from htc_figure_reads.htc_figure_pipeline import HtcFigurePipeline
from source_extract.diagrams.markers.marker_plot_config import MarkerPlotConfig
from source_extract.diagrams.markers.marker_read_result import MarkerReadResult

__all__ = [
    "HtcFigurePipeline",
    "MarkerPlotConfig",
    "MarkerReadResult",
]
