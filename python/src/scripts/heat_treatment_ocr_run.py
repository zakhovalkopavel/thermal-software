#!/usr/bin/env python3
"""Run catalogued heat-treatment OCR jobs one by one (Modal/local page-ocr).

Examples::

  make heat-treatment-ocr-list
  make heat-treatment-ocr-job JOB=a1-conde BACKEND=modal
  make heat-treatment-ocr-next BACKEND=modal
  make heat-treatment-ocr-priority BACKEND=modal
  make boiling-ocr            # selected boiling papers, local Surya

Existing ``page-NNNN.txt`` dumps are skipped unless ``FORCE=1``.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from heat_treatment_ocr.boiling_ocr_jobs import BOILING_ORDER
from heat_treatment_ocr.ocr_batch import OcrBatch
from heat_treatment_ocr.ocr_jobs import OCR_JOBS, PRIORITY_ORDER, OcrJob
from heat_treatment_ocr.ocr_progress import missing_pages
from heat_treatment_ocr.paths import ocr_job_dir, ocr_write_target, repo_root, sources_root

BATCHES: dict[str, tuple[str, ...]] = {"boiling": BOILING_ORDER}


def _job_complete(job: OcrJob, job_report: Path) -> bool:
    return not missing_pages(job, job_report)


def _run_job(
    job: OcrJob,
    *,
    root: Path,
    dpi: int | None,
    force: bool,
    quant: str | None,
    page_override: list[int],
) -> int:
    if job.skip_reason and not force:
        print(f"SKIP {job.job_id}: {job.skip_reason}", flush=True)
        return 0

    src_root = sources_root(root)
    source = src_root / job.source_rel
    job_report, ocr_dirname = ocr_write_target(job.job_id, root)

    if job.image_rels:
        images = [src_root / rel for rel in job.image_rels]
        missing = [p for p in images if not p.is_file()]
        if missing:
            print(f"images missing for {job.job_id}: {missing[0]}", file=sys.stderr)
            return 1
    else:
        images = []
        if not source.is_file():
            print(f"source missing for {job.job_id}: {source}", file=sys.stderr)
            return 1

    if _job_complete(job, ocr_job_dir(job.job_id, root)) and not force and not page_override:
        print(f"=== DONE {job.job_id} (all pages present) → {job_report}", flush=True)
        return 0

    pages = tuple(sorted(set(page_override))) if page_override else job.pages
    print(
        f"=== OCR {job.job_id} pick={job.pick_list} ref={job.ref} "
        f"pages={len(pages)} → {job_report}",
        flush=True,
    )
    if job.note:
        print(f"    {job.note}", flush=True)

    ocr_script = Path(__file__).resolve().parent / "heat_treatment_page_ocr.py"
    cmd: list[str] = [
        sys.executable,
        str(ocr_script),
        "--source",
        str(source),
        "--report-dir",
        str(job_report),
        "--ocr-dirname",
        ocr_dirname,
        "--source-id",
        job.job_id,
        "--ref",
        job.ref,
    ]
    for page in pages:
        cmd.extend(["--page", str(page)])
    for img in images:
        cmd.extend(["--image", str(img)])
    if dpi is not None:
        cmd.extend(["--dpi", str(dpi)])
    if force:
        cmd.append("--force")
    if quant:
        cmd.extend(["--quant", quant])

    import subprocess

    return int(subprocess.call(cmd))


def _list_jobs(root: Path) -> int:
    src_root = sources_root(root)
    print("Heat-treatment OCR jobs:")
    for job_id, job in OCR_JOBS.items():
        source = src_root / job.source_rel
        mark = "ok" if source.is_file() or job.image_rels else "MISSING"
        if job.image_rels:
            mark = (
                "ok"
                if all((src_root / rel).is_file() for rel in job.image_rels)
                else "MISSING"
            )
        done = "done" if _job_complete(job, ocr_job_dir(job.job_id, root)) else "pending"
        skip = f" SKIP:{job.skip_reason}" if job.skip_reason else ""
        print(
            f"  {job_id:36} {job.pick_list:4} pages={len(job.pages):4} "
            f"[{mark}/{done}]{skip}  {job.note}"
        )
    print(f"\nPriority order ({len(PRIORITY_ORDER)} jobs): {', '.join(PRIORITY_ORDER)}")
    print("Large books (explicit --job only): a3-solubility-handbook, b1–b4, b18-zakharchenko")
    return 0


def _list_batch(jobs: list[OcrJob], root: Path) -> int:
    left_total = 0
    for job in jobs:
        left = len(missing_pages(job, ocr_job_dir(job.job_id, root)))
        left_total += left
        mark = "ok" if (sources_root(root) / job.source_rel).is_file() else "MISSING"
        print(f"  {job.job_id:34} pages={len(job.pages):3} left={left:3} [{mark}]  {job.note}")
    print(f"{len(jobs)} papers, {sum(len(j.pages) for j in jobs)} pages, {left_total} left")
    return 0


def _next_pending(root: Path) -> str | None:
    for job_id in PRIORITY_ORDER:
        job = OCR_JOBS[job_id]
        if job.skip_reason:
            continue
        if not _job_complete(job, ocr_job_dir(job_id, root)):
            return job_id
    return None


def main(argv: list[str] | None = None) -> int:
    root = repo_root()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--job", action="append", default=[])
    parser.add_argument(
        "--priority",
        action="store_true",
        help="Run all PRIORITY_ORDER jobs sequentially",
    )
    parser.add_argument(
        "--next",
        action="store_true",
        help="Run the next incomplete PRIORITY_ORDER job only",
    )
    parser.add_argument(
        "--batch",
        choices=sorted(BATCHES),
        help="Run a named group of jobs; continue after a failed paper",
    )
    parser.add_argument("--page", type=int, action="append", default=[])
    parser.add_argument("--dpi", type=int, default=None)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--quant", default=None)
    args = parser.parse_args(argv)

    if args.batch:
        if args.job or args.next or args.priority or args.page or args.force:
            parser.error("--batch cannot be combined with --job, --next, --priority, --page, --force")
        batch_jobs = [OCR_JOBS[job_id] for job_id in BATCHES[args.batch]]
        if args.list:
            return _list_batch(batch_jobs, root)
        return OcrBatch(
            batch_jobs,
            run_job=lambda job: _run_job(
                job, root=root, dpi=args.dpi, force=False, quant=args.quant, page_override=[]
            ),
            dump_dir=lambda job_id: ocr_job_dir(job_id, root),
        ).run()

    if args.list:
        return _list_jobs(root)

    job_ids: list[str] = list(args.job)
    if args.priority:
        job_ids.extend(PRIORITY_ORDER)
    if args.next:
        nxt = _next_pending(root)
        if nxt is None:
            print("All PRIORITY_ORDER jobs complete.", flush=True)
            return 0
        job_ids.append(nxt)

    if not job_ids:
        parser.error("pass --list, --job, --next, and/or --priority")

    rc = 0
    seen: set[str] = set()
    for job_id in job_ids:
        if job_id in seen:
            continue
        seen.add(job_id)
        job = OCR_JOBS.get(job_id)
        if job is None:
            print(f"unknown job id: {job_id}", file=sys.stderr)
            print(f"known: {', '.join(OCR_JOBS)}", file=sys.stderr)
            return 1
        code = _run_job(
            job,
            root=root,
            dpi=args.dpi,
            force=args.force,
            quant=args.quant,
            page_override=args.page,
        )
        if code != 0:
            rc = code
            print(f"FAILED {job_id} exit={code}", file=sys.stderr)
            break
    return rc


if __name__ == "__main__":
    sys.exit(main())
