"""Index source formulas (``<math>`` blocks) from heat-treatment draft OCR.

Draft OCR lives beside each source under ``tmp/sources/<topic>/<group>/OCR/<source-id>/``
(container: ``/app/tmp/sources/<topic>/<group>/OCR/<source-id>/``): ``page-NNNN.ocr.json``
plus linearized ``page-NNNN.txt``.

Refs:
  Pick-list jobs in ``ocr_jobs.py``; OCR policy ``docs/scripts/OCR_POLICY.md``.
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from heat_treatment_ocr.ocr_jobs import OCR_JOBS, OcrJob
from heat_treatment_ocr.paths import OCR_JOB_REL, ocr_job_dir, report_dir, repo_root

_MATH = re.compile(
    r"<math(?P<attrs>[^>]*)>(?P<body>.*?)</math>",
    re.I | re.S,
)
_EQ_NUM = re.compile(
    r"""
    (?:\\quad|\\qquad)?\s*
    \(
      (?P<num>
        \d+(?:\.\d+)+   # 21.5.1
        |
        \d+\s*[-–]\s*\d+  # 4-11
        |
        \d+\.\d+         # 4.11
      )
    \)
    \s*$
    """,
    re.X,
)
_PAGE_NAME = re.compile(r"page-(\d{4})\.ocr\.json$", re.I)
# Inline single symbols / units (α, C_p, …) are not source formulas.
_TRIVIAL_INLINE = re.compile(
    r"""
    ^(?:
      \\[A-Za-z]+(?:_\{[^}]+\})?(?:\^\{[^}]+\})?
      |
      [A-Za-zΑ-ωА-яёЁ][A-Za-z0-9]*
        (?:_\{[^}]+\})?(?:\^\{[^}]+\})?
      |
      \\mathrm\{[^}]+\}
      |
      \\text\{[^}]+\}
    )$
    """,
    re.X,
)


@dataclass(frozen=True)
class SourceFormula:
    """One OCR math formula with optional printed equation number."""

    job_id: str
    pick_list: str
    ref: str
    pdf_page: int
    block_index: int
    display: bool
    latex: str
    equation_number: str | None
    source_rel: str

    @property
    def id(self) -> str:
        if self.equation_number:
            return f"{self.job_id}:{self.equation_number}"
        return f"{self.job_id}:p{self.pdf_page}-b{self.block_index}"


class SourceFormulaIndex:
    """Scan draft ``.ocr.json`` dumps and build a formula index report."""

    @staticmethod
    def scan_job(job: OcrJob, ocr_dir: Path) -> list[SourceFormula]:
        """Extract formulas from one job's OCR directory."""
        if not ocr_dir.is_dir():
            return []
        out: list[SourceFormula] = []
        for path in sorted(ocr_dir.glob("page-*.ocr.json")):
            m = _PAGE_NAME.search(path.name)
            if not m:
                continue
            pdf_page = int(m.group(1))
            payload = json.loads(path.read_text(encoding="utf-8"))
            blocks = payload.get("blocks") or []
            for bi, block in enumerate(blocks):
                if block.get("skipped"):
                    continue
                html = (block.get("html") or "").strip()
                if not html:
                    continue
                for match in _MATH.finditer(html):
                    latex = SourceFormulaIndex._normalize_latex(match.group("body"))
                    if not latex:
                        continue
                    attrs = match.group("attrs") or ""
                    display = (
                        "display" in attrs.lower()
                        or html.lstrip().lower().startswith("<math")
                    )
                    eq = SourceFormulaIndex._equation_number(latex)
                    body = SourceFormulaIndex._strip_equation_number(latex, eq)
                    if not SourceFormulaIndex._is_formula(body, display, eq):
                        continue
                    out.append(
                        SourceFormula(
                            job_id=job.job_id,
                            pick_list=job.pick_list,
                            ref=job.ref,
                            pdf_page=pdf_page,
                            block_index=bi,
                            display=display,
                            latex=body,
                            equation_number=eq,
                            source_rel=str(
                                Path(OCR_JOB_REL[job.job_id]) / path.name
                            ),
                        )
                    )
        return out

    @staticmethod
    def scan_all(
        root: Path | None = None,
        *,
        job_ids: list[str] | None = None,
    ) -> dict[str, Any]:
        """Scan every catalogued job that has draft OCR (or a job-id filter)."""
        base = root or repo_root()
        ocr_root = None
        jobs = list(OCR_JOBS.values())
        if job_ids:
            wanted = set(job_ids)
            jobs = [j for j in jobs if j.job_id in wanted]
        formulas: list[SourceFormula] = []
        job_summaries: list[dict[str, Any]] = []
        for job in jobs:
            ocr_dir = ocr_job_dir(job.job_id, base)
            found = SourceFormulaIndex.scan_job(job, ocr_dir)
            page_files = (
                len(list(ocr_dir.glob("page-*.ocr.json"))) if ocr_dir.is_dir() else 0
            )
            job_summaries.append(
                {
                    "jobId": job.job_id,
                    "pickList": job.pick_list,
                    "ref": job.ref,
                    "ocrDir": str(ocr_dir),
                    "ocrPages": page_files,
                    "formulaCount": len(found),
                    "numberedCount": sum(
                        1 for f in found if f.equation_number
                    ),
                }
            )
            formulas.extend(found)
        formulas.sort(
            key=lambda f: (f.job_id, f.pdf_page, f.block_index, f.latex)
        )
        return {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "ocrRoot": str(ocr_root),
            "ocrRootNote": (
                "Host: tmp/sources/<topic>/<group>/OCR/<source-id>/; "
                "container: /app/tmp/sources/<topic>/<group>/OCR/<source-id>/"
            ),
            "jobCount": len(job_summaries),
            "jobsWithOcr": sum(1 for j in job_summaries if j["ocrPages"] > 0),
            "formulaCount": len(formulas),
            "numberedCount": sum(1 for f in formulas if f.equation_number),
            "jobs": job_summaries,
            "formulas": [SourceFormulaIndex._to_json(f) for f in formulas],
        }

    @staticmethod
    def write_report(
        root: Path | None = None,
        *,
        job_ids: list[str] | None = None,
        out_dir: Path | None = None,
    ) -> dict[str, Path]:
        """Write ``source-formulas.json`` and ``.md`` next to the OCR tree."""
        base = root or repo_root()
        index = SourceFormulaIndex.scan_all(base, job_ids=job_ids)
        dest = out_dir or report_dir(base)
        dest.mkdir(parents=True, exist_ok=True)
        json_path = dest / "source-formulas.json"
        md_path = dest / "source-formulas.md"
        json_path.write_text(
            json.dumps(index, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        md_path.write_text(
            SourceFormulaIndex.to_markdown(index),
            encoding="utf-8",
        )
        return {"json": json_path, "markdown": md_path}

    @staticmethod
    def to_markdown(index: dict[str, Any]) -> str:
        """Render the index as a readable markdown report."""
        lines: list[str] = [
            "# Heat-treatment source formula index",
            "",
            f"Generated: `{index['generatedAt']}`",
            "",
            f"Draft OCR root: `{index['ocrRoot']}`",
            "",
            index["ocrRootNote"],
            "",
            (
                f"Jobs scanned: **{index['jobCount']}** "
                f"(with OCR pages: **{index['jobsWithOcr']}**). "
                f"Formulas: **{index['formulaCount']}** "
                f"(numbered: **{index['numberedCount']}**)."
            ),
            "",
            "## Jobs",
            "",
            "| Job | Pick | Ref | OCR pages | Formulas | Numbered |",
            "|---|---|---|---:|---:|---:|",
        ]
        for job in index["jobs"]:
            if job["ocrPages"] == 0 and job["formulaCount"] == 0:
                continue
            lines.append(
                f"| `{job['jobId']}` | {job['pickList']} | `{job['ref']}` | "
                f"{job['ocrPages']} | {job['formulaCount']} | "
                f"{job['numberedCount']} |"
            )
        lines.extend(["", "## Formulas by job", ""])
        current_job: str | None = None
        for raw in index["formulas"]:
            if raw["jobId"] != current_job:
                current_job = raw["jobId"]
                lines.extend(
                    [
                        f"### `{current_job}` ({raw['pickList']}, `{raw['ref']}`)",
                        "",
                    ]
                )
            num = raw.get("equationNumber") or "—"
            kind = "display" if raw["display"] else "inline"
            lines.append(
                f"- **{num}** · p.{raw['pdfPage']} · {kind} · "
                f"`{raw['sourceRel']}`"
            )
            lines.append("")
            lines.append(f"  `${raw['latex']}$`")
            lines.append("")
        return "\n".join(lines) + "\n"

    @staticmethod
    def _to_json(formula: SourceFormula) -> dict[str, Any]:
        data = asdict(formula)
        return {
            "id": formula.id,
            "jobId": data["job_id"],
            "pickList": data["pick_list"],
            "ref": data["ref"],
            "pdfPage": data["pdf_page"],
            "blockIndex": data["block_index"],
            "display": data["display"],
            "latex": data["latex"],
            "equationNumber": data["equation_number"],
            "sourceRel": data["source_rel"],
        }

    @staticmethod
    def _normalize_latex(body: str) -> str:
        text = body.replace("\n", " ").strip()
        text = re.sub(r"\s+", " ", text)
        return text

    @staticmethod
    def _is_formula(latex: str, display: bool, eq: str | None) -> bool:
        """Keep display / numbered equations; drop trivial inline symbols."""
        if eq or display:
            return True
        compact = latex.strip()
        if not compact:
            return False
        if _TRIVIAL_INLINE.match(compact):
            return False
        if any(op in compact for op in ("=", r"\sim", r"\approx", r"\propto", "<", ">")):
            return True
        if len(compact) >= 24:
            return True
        return False

    @staticmethod
    def _equation_number(latex: str) -> str | None:
        m = _EQ_NUM.search(latex)
        if not m:
            return None
        return re.sub(r"\s+", "", m.group("num").replace("–", "-"))

    @staticmethod
    def _strip_equation_number(latex: str, eq: str | None) -> str:
        if not eq:
            return latex
        return _EQ_NUM.sub("", latex).rstrip(" .;,").strip()
