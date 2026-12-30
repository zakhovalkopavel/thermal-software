"""htc_data.cli — Build or check ``shared/processed/htc-data``."""

from __future__ import annotations

import argparse

from htc_data.builder import HtcDataBuilder
from htc_data.paths import HtcDataPaths


def main(argv: list[str] | None = None) -> int:
    """Write the dataset, or report files that differ from their sources."""
    parser = argparse.ArgumentParser(description="Group measured heat-transfer data by fluid.")
    parser.add_argument("command", choices=("build", "check"))
    command = parser.parse_args(argv).command
    paths = HtcDataPaths.default()
    documents = {path: HtcDataBuilder.dump(doc) for path, doc in HtcDataBuilder(paths).build().items()}
    existing = {str(p.relative_to(paths.output)): p for p in paths.output.rglob("*.json")}
    if command == "check":
        stale = [
            path for path in sorted({*documents, *existing})
            if path not in documents or path not in existing
            or existing[path].read_text(encoding="utf-8") != documents[path]
        ]
        for path in stale:
            print(f"out of date: {path}")
        return 1 if stale else 0
    for path in set(existing) - set(documents):
        existing[path].unlink()
    for path, text in documents.items():
        target = paths.output / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
    print(f"wrote {len(documents)} files to {paths.output}")
    return 0
