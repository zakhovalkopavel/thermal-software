"""htc_figure_reads.paths — Working report and source roots for figure reads."""

from __future__ import annotations

from pathlib import Path

CONTAINER_REPORT_ROOT = Path("/app/reports/htc/figure-pipeline")
HOST_REPORT_ROOT = Path("tmp/reports/python/htc/figure-pipeline")
CONTAINER_SOURCE_ROOT = Path("/app/tmp/sources")
HOST_SOURCE_ROOT = Path("tmp/sources")


class FigureReadPaths:
    """Resolve container or host roots without writing outside the project tmp tree."""

    @staticmethod
    def report_root() -> Path:
        if CONTAINER_REPORT_ROOT.parent.parent.exists():
            return CONTAINER_REPORT_ROOT
        return HOST_REPORT_ROOT

    @staticmethod
    def source_root() -> Path:
        if CONTAINER_SOURCE_ROOT.exists():
            return CONTAINER_SOURCE_ROOT
        return HOST_SOURCE_ROOT
