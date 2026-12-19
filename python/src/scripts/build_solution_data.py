#!/usr/bin/env python3
"""Build shared/processed/solution-data and link compound-data entries.

Reads ``shared/processed/solution/`` and aqueous heat-treatment A2/A3 tables.
Writes compound-centric experimental files and ``models/<property>/<model>.json``.
Patches matching ``compound-data`` entries with ``solutionData`` when the link is
missing or invalid.

Refs:
  [87] ConcentrativePropertiesHandbook
  [92] Conde2014
  [97] Zemaitis1986
"""

from __future__ import annotations

import argparse
import json
import sys

from solution_data.build import SolutionDataBuild


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--no-link-compound-data",
        action="store_true",
        help="Skip patching shared/processed/compound-data entries",
    )
    args = parser.parse_args(argv)
    summary = SolutionDataBuild.run(
        link_compound_data=not args.no_link_compound_data,
    )
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
