"""Flushed extract progress line for the CLI and the Analyze job log."""
from __future__ import annotations


def extract_progress(message: str) -> None:
    """Print one extract progress line and flush it to the job log."""
    print(f"[extract] {message}", flush=True)
