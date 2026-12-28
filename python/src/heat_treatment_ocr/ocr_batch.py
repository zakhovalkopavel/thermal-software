"""heat_treatment_ocr.ocr_batch — Run a list of OCR jobs, resume, and report failures."""

from __future__ import annotations

import sys
import time
from collections.abc import Callable, Sequence
from pathlib import Path

from heat_treatment_ocr.ocr_job import OcrJob
from heat_treatment_ocr.ocr_progress import missing_pages

# Mean of 494 local Surya q8 pages at 300 dpi on a 12-thread CPU (December 2026).
# Used only until this run has finished pages of its own.
DEFAULT_SECONDS_PER_PAGE = 176.0


class OcrBatch:
    """Run jobs in order; a failed paper does not stop the following ones."""

    def __init__(
        self,
        jobs: Sequence[OcrJob],
        *,
        run_job: Callable[[OcrJob], int],
        dump_dir: Callable[[str], Path],
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._jobs = tuple(jobs)
        self._run_job = run_job
        self._dump_dir = dump_dir
        self._clock = clock

    def run(self) -> int:
        """Return 0 when every catalogued page has a dump, else 1."""
        pending = [job for job in self._jobs if self._missing(job)]
        print(f"Batch: {len(self._jobs)} papers, {len(pending)} with pages to read", flush=True)

        pages_done = 0
        seconds_spent = 0.0
        failed: list[str] = []
        for index, job in enumerate(pending, start=1):
            before = len(self._missing(job))
            pages_left = sum(len(self._missing(j)) for j in pending[index - 1 :])
            pace = seconds_spent / pages_done if pages_done else DEFAULT_SECONDS_PER_PAGE
            print(
                f"\n[{index}/{len(pending)}] {job.job_id}: {before} pages; "
                f"{pages_left} left in the batch, about {pages_left * pace / 3600:.1f} h",
                flush=True,
            )
            started = self._clock()
            code = self._run_job(job)
            after = len(self._missing(job))
            if after < before:
                pages_done += before - after
                seconds_spent += self._clock() - started
            if code != 0 or after:
                failed.append(f"{job.job_id} (exit {code}, {after} pages missing)")
                print(f"FAILED {failed[-1]}; continuing", file=sys.stderr, flush=True)

        print(f"\nBatch finished: {pages_done} pages read, {len(failed)} papers failed", flush=True)
        for line in failed:
            print(f"  FAILED {line}", file=sys.stderr, flush=True)
        return 1 if failed else 0

    def _missing(self, job: OcrJob) -> list[int]:
        return missing_pages(job, self._dump_dir(job.job_id))
