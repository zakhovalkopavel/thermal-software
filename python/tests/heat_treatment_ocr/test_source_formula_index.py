"""Source formula index from draft OCR math blocks."""

from __future__ import annotations

import json
from pathlib import Path

from heat_treatment_ocr.ocr_jobs import OcrJob
from heat_treatment_ocr.source_formula_index import SourceFormulaIndex


_SAMPLE = {
    "blocks": [
        {
            "html": (
                '<math display="block">'
                r"\alpha \sim q^{2/3}. \quad (21.5.1)"
                "</math>"
            ),
            "skipped": False,
        },
        {
            "html": "<p>Inline <math>\\alpha</math> mention.</p>",
            "skipped": False,
        },
        {
            "html": (
                '<math display="block">'
                r"\alpha = cq^{2/3}. \quad (4-8)"
                "</math>"
            ),
            "skipped": False,
        },
    ]
}


def test_scan_job_extracts_numbered_and_inline(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0292.ocr.json").write_text(
        json.dumps(_SAMPLE),
        encoding="utf-8",
    )
    job = OcrJob(
        job_id="b1-kutateladze-1979",
        pick_list="B1",
        ref="Kutateladze1979",
        source_rel="thermal-exchange/boiling/kut.pdf",
        pages=(292,),
    )
    found = SourceFormulaIndex.scan_job(job, ocr)
    # Trivial inline ``\alpha`` is dropped; numbered display eqs kept.
    assert len(found) == 2
    by_num = {f.equation_number: f for f in found if f.equation_number}
    assert by_num["21.5.1"].latex == r"\alpha \sim q^{2/3}"
    assert by_num["21.5.1"].display is True
    assert by_num["4-8"].latex == r"\alpha = cq^{2/3}"


def test_write_report_markdown(tmp_path: Path) -> None:
    ocr_root = tmp_path / "heat-treatment"
    job_ocr = ocr_root / "b1-kutateladze-1979" / "ocr"
    job_ocr.mkdir(parents=True)
    (job_ocr / "page-0292.ocr.json").write_text(
        json.dumps(_SAMPLE),
        encoding="utf-8",
    )
    # Point report_dir at tmp_path by mimicking container layout under root.
    # write_report with out_dir bypasses catalog scan of missing jobs.
    from heat_treatment_ocr.ocr_jobs import OCR_JOBS

    job = OCR_JOBS["b1-kutateladze-1979"]
    formulas = SourceFormulaIndex.scan_job(job, job_ocr)
    index = {
        "generatedAt": "2026-01-01T00:00:00+00:00",
        "ocrRoot": str(ocr_root),
        "ocrRootNote": "test",
        "jobCount": 1,
        "jobsWithOcr": 1,
        "formulaCount": len(formulas),
        "numberedCount": sum(1 for f in formulas if f.equation_number),
        "jobs": [
            {
                "jobId": job.job_id,
                "pickList": job.pick_list,
                "ref": job.ref,
                "ocrDir": "b1-kutateladze-1979/ocr",
                "ocrPages": 1,
                "formulaCount": len(formulas),
                "numberedCount": 2,
            }
        ],
        "formulas": [SourceFormulaIndex._to_json(f) for f in formulas],
    }
    md = SourceFormulaIndex.to_markdown(index)
    assert "21.5.1" in md
    assert "b1-kutateladze-1979" in md
    assert r"\alpha \sim q^{2/3}" in md
