"""htc_figure_reads.cli — HTC adapter command line for marker-plot reading."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from htc_figure_reads.htc_figure_config_loader import HtcFigureConfigLoader
from htc_figure_reads.htc_figure_pipeline import HtcFigurePipeline
from htc_figure_reads.paths import FigureReadPaths
from source_extract.diagrams.markers.review_status import ReviewStatus


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Detect marker candidates and write working review files."
    )
    parser.add_argument("--config", required=True, help="figure config JSON")
    parser.add_argument("--out", default="", help="working output folder")
    args = parser.parse_args(argv)
    config = HtcFigureConfigLoader().load(Path(args.config))
    output = Path(args.out) if args.out else FigureReadPaths.report_root() / config.figure_id
    result = HtcFigurePipeline().run(config, output)
    print(
        json.dumps(
            {
                "id": result.figure_id,
                "autoKeep": result.count(ReviewStatus.AUTO_KEEP),
                "review": result.count(ReviewStatus.REVIEW),
                "total": len(result.marks),
                "out": str(result.output_dir),
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
