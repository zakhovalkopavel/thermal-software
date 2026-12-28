"""OcrBatch: resume, continue after a failure, exit code."""

from pathlib import Path

import pytest

from heat_treatment_ocr.ocr_batch import OcrBatch
from heat_treatment_ocr.ocr_job import OcrJob


def _job(job_id: str, pages: tuple[int, ...]) -> OcrJob:
    return OcrJob(job_id=job_id, pick_list="t", ref="r", source_rel=f"{job_id}.pdf", pages=pages)


def _write_pages(folder: Path, pages: tuple[int, ...]) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for page in pages:
        (folder / f"page-{page:04d}.txt").write_text("ok\n", encoding="utf-8")


def test_skips_finished_papers_and_returns_zero(tmp_path: Path) -> None:
    _write_pages(tmp_path / "done", (1, 2))
    called: list[str] = []

    def run_job(job: OcrJob) -> int:
        called.append(job.job_id)
        _write_pages(tmp_path / job.job_id, job.pages)
        return 0

    jobs = [_job("done", (1, 2)), _job("todo", (1, 2, 3))]
    batch = OcrBatch(jobs, run_job=run_job, dump_dir=lambda job_id: tmp_path / job_id)
    assert batch.run() == 0
    assert called == ["todo"]


def test_continues_after_a_failed_paper(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    called: list[str] = []

    def run_job(job: OcrJob) -> int:
        called.append(job.job_id)
        if job.job_id == "bad":
            return 1
        _write_pages(tmp_path / job.job_id, job.pages)
        return 0

    jobs = [_job("bad", (1,)), _job("good", (1,))]
    batch = OcrBatch(jobs, run_job=run_job, dump_dir=lambda job_id: tmp_path / job_id)
    assert batch.run() == 1
    assert called == ["bad", "good"]
    assert "FAILED bad (exit 1, 1 pages missing)" in capsys.readouterr().err


def test_missing_pages_fail_even_with_exit_zero(tmp_path: Path) -> None:
    batch = OcrBatch(
        [_job("empty", (1,))], run_job=lambda job: 0, dump_dir=lambda job_id: tmp_path / job_id
    )
    assert batch.run() == 1


def test_time_estimate_uses_the_pace_of_this_run(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    ticks = iter((0.0, 3600.0, 3600.0, 7200.0))

    def run_job(job: OcrJob) -> int:
        _write_pages(tmp_path / job.job_id, job.pages)
        return 0

    jobs = [_job("a", (1,)), _job("b", (1, 2))]
    OcrBatch(
        jobs, run_job=run_job, dump_dir=lambda job_id: tmp_path / job_id, clock=lambda: next(ticks)
    ).run()
    assert "[2/2] b: 2 pages; 2 left in the batch, about 2.0 h" in capsys.readouterr().out
