"""Boiling OCR batch: catalog, dump layout, and resume check."""

from pathlib import Path

import pytest

from heat_treatment_ocr.boiling_ocr_jobs import BOILING_OCR_JOBS, BOILING_ORDER
from heat_treatment_ocr.ocr_job import OcrJob
from heat_treatment_ocr.ocr_jobs import OCR_JOBS
from heat_treatment_ocr.ocr_progress import expected_pages, missing_pages
from heat_treatment_ocr.paths import OCR_JOB_REL, sources_root


def test_every_batch_job_is_in_the_main_catalog_with_a_dump_folder() -> None:
    for job_id in BOILING_ORDER:
        assert OCR_JOBS[job_id] is BOILING_OCR_JOBS[job_id]
        group = str(Path(OCR_JOBS[job_id].source_rel).parent)
        assert OCR_JOB_REL[job_id] == f"{group}/OCR/{job_id}"


def test_dump_folders_are_not_shared_between_jobs() -> None:
    assert len(set(OCR_JOB_REL.values())) == len(OCR_JOB_REL)


def test_pages_are_unique_and_ascending() -> None:
    for job in BOILING_OCR_JOBS.values():
        assert list(job.pages) == sorted(set(job.pages)), job.job_id
        assert job.pages[0] >= 1


def test_batch_sources_exist_when_the_pool_is_mounted() -> None:
    if not (sources_root() / "thermal-exchange" / "boiling").is_dir():
        pytest.skip("source pool is not mounted")
    for job in BOILING_OCR_JOBS.values():
        assert (sources_root() / job.source_rel).is_file(), job.source_rel


def test_pdftotext_sidecars_do_not_count_as_finished_pages(tmp_path: Path) -> None:
    job = OcrJob(job_id="x", pick_list="t", ref="r", source_rel="x.pdf", pages=(1, 2, 5, 6))
    for page in (1, 2):
        (tmp_path / f"page-{page:04d}.txt").write_text("ok\n", encoding="utf-8")
        (tmp_path / f"page-{page:04d}.pdftotext.txt").write_text("ok\n", encoding="utf-8")
    assert missing_pages(job, tmp_path) == [5, 6]


def test_image_sets_are_numbered_from_one(tmp_path: Path) -> None:
    job = OcrJob(
        job_id="x", pick_list="t", ref="r", source_rel="a.png", pages=(1,), image_rels=("a.png", "b.png")
    )
    assert expected_pages(job) == (1, 2)
    assert missing_pages(job, tmp_path / "absent") == [1, 2]
