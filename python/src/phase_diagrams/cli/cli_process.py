"""Run the phase-diagram CLI in a fresh interpreter and stream its lines."""
from __future__ import annotations

import os
import subprocess
import sys
from collections.abc import Callable


def run_cli_process(argv: list[str], log_fn: Callable[[str], None] | None = None) -> int:
    """Execute one CLI command in a new process.

    The review server stays up while source files change. A child process loads
    the current modules, so Analyze uses the curve construction on disk.
    """
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    command = [
        sys.executable,
        "-u",
        "-c",
        "import sys; from phase_diagrams.cli.main import main; raise SystemExit(main(sys.argv[1:]))",
        *argv,
    ]
    process = subprocess.Popen(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        env=env,
    )
    assert process.stdout is not None
    for line in process.stdout:
        text = line.rstrip("\n")
        if text.strip() and callable(log_fn):
            log_fn(text)
    return int(process.wait())
