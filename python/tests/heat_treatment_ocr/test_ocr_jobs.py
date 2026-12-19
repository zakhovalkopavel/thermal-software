"""Catalog sanity for heat-treatment OCR jobs."""

from heat_treatment_ocr.ocr_jobs import OCR_JOBS, PRIORITY_ORDER


def test_priority_jobs_are_catalogued() -> None:
    for job_id in PRIORITY_ORDER:
        assert job_id in OCR_JOBS


def test_no_duplicate_job_ids() -> None:
    assert len(OCR_JOBS) == len(set(OCR_JOBS))


def test_u8_is_marked_skip() -> None:
    assert OCR_JOBS["u8-nan02-wrong-content"].skip_reason
