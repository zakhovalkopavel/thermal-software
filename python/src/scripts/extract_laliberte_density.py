#!/usr/bin/env python3
"""Extract the Laliberté–Cooper 2004 density supporting information.

Reads the born-digital text layer (``pdftotext -bbox-layout``) and writes one
JSON document under the heat-treatment report directory.
``promote_laliberte_density`` writes one dataset file per solute from that report.

The PDF is the Part 1 spreadsheet print, not the 11-page journal article.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from heat_treatment_data.parse_laliberte_density import parse_laliberte_density
from heat_treatment_data.paths import ocr_report_dir, repo_root

DEFAULT_NAME = "Density of aqueous electrolyte solutions (Laliberté, Cooper 2004).pdf"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=None)
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args(argv)

    source = args.source or (
        repo_root()
        / "tmp"
        / "sources"
        / "solutions"
        / "transport-models"
        / DEFAULT_NAME
    )
    out = args.out or (
        ocr_report_dir() / "u2-laliberte-density" / "laliberte-cooper-2004-density.json"
    )
    document = parse_laliberte_density(source)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        json.dumps(document, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    summary = {
        "out": str(out),
        "soluteCount": document["soluteCount"],
        "pointCount": document["pointCount"],
        "warnings": document["warnings"],
    }
    print(json.dumps(summary, indent=2))
    return 1 if document["warnings"] else 0


if __name__ == "__main__":
    sys.exit(main())
