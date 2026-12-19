"""Paths for the solution-data build.

Refs:
  [86] ConcentrativePropertiesHandbook
"""

from __future__ import annotations

from pathlib import Path


class SolutionDataPaths:
    """Resolve repo, source, and output directories for solution-data."""

    @staticmethod
    def repo_root() -> Path:
        here = Path(__file__).resolve()
        for parent in here.parents:
            if (parent / "shared").is_dir() and (
                (parent / "python").is_dir() or parent.name == "app"
            ):
                return parent
        return Path("/app")

    @staticmethod
    def solution_dir(root: Path | None = None) -> Path:
        root = root or SolutionDataPaths.repo_root()
        return root / "shared" / "processed" / "solution"

    @staticmethod
    def heat_treatment_dir(root: Path | None = None) -> Path:
        root = root or SolutionDataPaths.repo_root()
        return root / "shared" / "processed" / "heat-treatment"

    @staticmethod
    def output_dir(root: Path | None = None) -> Path:
        root = root or SolutionDataPaths.repo_root()
        return root / "shared" / "processed" / "solution-data"

    @staticmethod
    def compounds_dir(root: Path | None = None) -> Path:
        return SolutionDataPaths.output_dir(root) / "compounds"

    @staticmethod
    def models_dir(root: Path | None = None) -> Path:
        return SolutionDataPaths.output_dir(root) / "models"

    @staticmethod
    def compound_data_dir(root: Path | None = None) -> Path:
        root = root or SolutionDataPaths.repo_root()
        return root / "shared" / "processed" / "compound-data"

    @staticmethod
    def report_dir(root: Path | None = None) -> Path:
        root = root or SolutionDataPaths.repo_root()
        if (root / "reports").is_dir() and not (root / "tmp" / "reports" / "python").is_dir():
            return root / "reports" / "solution-data"
        return root / "tmp" / "reports" / "python" / "solution-data"
