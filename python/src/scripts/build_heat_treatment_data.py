#!/usr/bin/env python3
"""Build promoted heat-treatment datasets from Surya OCR dumps.

Writes under ``shared/processed/heat-treatment/`` and rebuilds ``index.json``.

Refs:
  [86] ConcentrativePropertiesHandbook
  [87] FrenchHamill1929
  [88] Grabov2014
  [89] KobaskoHtFundamentals
  [90] Kobasko2022Contemporary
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
