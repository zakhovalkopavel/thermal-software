#!/usr/bin/env python3
"""Build promoted heat-treatment datasets from Surya OCR dumps.

Writes under ``shared/processed/heat-treatment/`` and rebuilds ``index.json``.

Refs:
  [87] ConcentrativePropertiesHandbook
  [88] FrenchHamill1929
  [89] Grabov2014
  [90] KobaskoHtFundamentals
  [91] Kobasko2022Contemporary
"""

from __future__ import annotations

import argparse
import json
import sys

from heat_treatment_data.build import build_datasets


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args(argv)
    summary = build_datasets()
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
