"""
htc_figure_reads.htc_figure_pipeline — HTC adapter around the marker-plot reader.

The output is a working list. A point is stored only after overlay acceptance.
This adapter never writes ``shared/processed/heat-transfer/``.

Refs
----
  MarkerPlotConfig.ref_key names the work that prints the page.
"""

from __future__ import annotations

from pathlib import Path

from source_extract.diagrams.markers.marker_plot_config import MarkerPlotConfig
from source_extract.diagrams.markers.marker_plot_reader import MarkerPlotReader
from source_extract.diagrams.markers.marker_read_result import MarkerReadResult


class HtcFigurePipeline:
    """Run the generic marker reader and keep HTC working files out of the dataset."""

    def run(self, config: MarkerPlotConfig, output_dir: Path) -> MarkerReadResult:
        if "shared/processed/heat-transfer" in output_dir.as_posix():
            raise ValueError("working pipeline output stays under tmp reports")
        return MarkerPlotReader().run(config, output_dir)
