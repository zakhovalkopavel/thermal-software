"""Stream CLI lines into a source-extract job log while a command is running."""
from __future__ import annotations

from collections.abc import Callable


class JobLogWriter:
    """File-like stdout/stderr sink that forwards each completed line."""

    def __init__(self, log_fn: Callable[[str], None] | None) -> None:
        self._log = log_fn
        self._pending = ""

    def write(self, text: str) -> int:
        if not text:
            return 0
        self._pending += text
        while "\n" in self._pending:
            line, self._pending = self._pending.split("\n", 1)
            self._emit(line)
        return len(text)

    def flush(self) -> None:
        if self._pending:
            self._emit(self._pending)
            self._pending = ""

    def _emit(self, line: str) -> None:
        if line.strip() and callable(self._log):
            self._log(line)
