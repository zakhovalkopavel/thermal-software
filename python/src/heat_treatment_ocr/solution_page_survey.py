"""
heat_treatment_ocr.solution_page_survey — Tesseract page map for Surya.

Reads the orientation drafts and writes ``page-map.json``. Those drafts are
not dataset text.

Refs:
  docs/scripts/OCR_POLICY.md
  docs/scripts/heat-treatment/SOLUTION_PAGE_MAP.md
"""

from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from heat_treatment_ocr.paths import report_dir, sources_root
from heat_treatment_ocr.solution_page_classifier import SolutionPageClassifier
from heat_treatment_ocr.solution_page_record import SolutionPageRecord
from heat_treatment_ocr.solution_source import SolutionSources

_INTERPARTICLE_PDF = (
    "solutions/aseyev/Electrolytes interparticle interactions (Aseyev 1998).pdf"
)
_STEPS = ("coefficients", "surface-tension", "thermal-conductivity", "equilibria")
_DRAFT_REL = {
    "aseev-methods": "solutions/aseyev/OCR-tesseract/aseyev-methods",
    "aseev-properties": "solutions/aseyev/OCR-tesseract/aseyev-properties",
    "aseev-equilibria": "solutions/aseyev/OCR-tesseract/aseyev-equilibria",
    "aseev-interparticle": "solutions/aseyev/OCR-tesseract/aseyev-interparticle",
    "matubayasi": "solutions/transport-models/OCR-tesseract/matubayasi-2013",
}


class SolutionPageSurvey:
    """Build the step lists the OCR command reads."""

    @staticmethod
    def default_dest(root: Path | None = None) -> Path:
        return report_dir(root) / "solution-ocr"

    @staticmethod
    def draft_root(root: Path | None = None) -> Path:
        return sources_root(root)

    @staticmethod
    def load_draft(draft_dir: Path) -> list[tuple[int, str]]:
        """Contiguous ``page-NNNN.txt`` files. A hole is an error."""
        if not draft_dir.is_dir():
            raise FileNotFoundError(
                f"missing Tesseract draft {draft_dir}. The page map is orientation only."
            )
        files = sorted(draft_dir.glob("page-*.txt"))
        pages = [int(path.stem.split("-")[1]) for path in files]
        if not pages or pages != list(range(1, pages[-1] + 1)):
            raise ValueError(f"{draft_dir} is not a contiguous page-0001.txt draft")
        loaded = [
            (page, path.read_text(encoding="utf-8", errors="replace"))
            for page, path in zip(pages, files)
        ]
        return loaded

    @staticmethod
    def survey(draft_root: Path) -> dict[str, Any]:
        records: list[SolutionPageRecord] = []
        for source in SolutionSources.scanned():
            pages = SolutionPageSurvey.load_draft(draft_root / _DRAFT_REL[source.draft_id])
            records.extend(SolutionPageClassifier.classify(source.source_id, pages))
        return SolutionPageSurvey._report(records, draft_root)

    @staticmethod
    def write(dest: Path, report: dict[str, Any]) -> dict[str, Path]:
        dest.mkdir(parents=True, exist_ok=True)
        json_path = dest / "page-map.json"
        md_path = dest / "page-map.md"
        json_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        md_path.write_text(SolutionPageSurvey.to_markdown(report), encoding="utf-8")
        return {"json": json_path, "markdown": md_path}

    @staticmethod
    def _report(records: list[SolutionPageRecord], draft_root: Path) -> dict[str, Any]:
        steps: dict[str, list[dict[str, Any]]] = {name: [] for name in _STEPS}
        by_source: dict[str, list[SolutionPageRecord]] = {}
        for record in records:
            by_source.setdefault(record.source_id, []).append(record)
        for source in SolutionSources.scanned():
            source_records = by_source.get(source.source_id, [])
            for step in _STEPS:
                pages = sorted({
                    record.pdf_page
                    for record in source_records
                    if record.step == step and record.role != "skip"
                })
                if not pages:
                    continue
                steps[step].append({
                    "sourceId": source.source_id,
                    "ref": source.ref,
                    "pdfRel": source.pdf_rel,
                    "ocrPages": pages,
                })
        counts = Counter(record.role for record in records)
        return {
            "kind": "solution-page-map",
            "orientation": "tesseract",
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "steps": steps,
            "roleCounts": dict(counts),
            "skipped": SolutionPageSurvey._skipped(records, draft_root),
            "pages": [record.to_dict() for record in records if record.role != "skip"],
        }

    @staticmethod
    def _skipped(records: list[SolutionPageRecord], draft_root: Path) -> list[dict[str, str]]:
        grouped: dict[tuple[str, str], list[int]] = {}
        for record in records:
            if record.role != "skip":
                continue
            grouped.setdefault((record.source_id, record.reason), []).append(record.pdf_page)
        rows = [
            {"sourceId": source_id, "pages": _ranges(pages), "reason": reason}
            for (source_id, reason), pages in grouped.items()
        ]
        interparticle = draft_root / _DRAFT_REL["aseev-interparticle"]
        count = len(list(interparticle.glob("page-*.txt"))) if interparticle.is_dir() else 0
        span = f"1-{count}" if count else "all"
        rows.append({
            "sourceId": "aseyev-interparticle",
            "pages": span,
            "reason": (
                "Not scanned. Ion-potential, vapor-pressure, and electrical-conductivity "
                "tables are the Methods copy. "
                f"PDF {_INTERPARTICLE_PDF}"
            ),
        })
        return rows

    @staticmethod
    def to_markdown(report: dict[str, Any]) -> str:
        lines = [
            "# Solution handbooks — Surya page map",
            "",
            "Tesseract orientation only. Dataset numbers come from Surya `page-NNNN.txt`.",
            "",
            f"Generated: `{report['generatedAt']}`",
            "",
            "## Commands",
            "",
            "```bash",
            "make heat-treatment-solution-pages",
            "make heat-treatment-solution-ocr STEP=coefficients BACKEND=modal",
            "make heat-treatment-solution-ocr STEP=surface-tension BACKEND=modal",
            "make heat-treatment-solution-ocr STEP=thermal-conductivity BACKEND=modal",
            "make heat-treatment-solution-ocr STEP=equilibria BACKEND=modal",
            "make heat-treatment-solution-datasets STEP=coefficients",
            "```",
            "",
            "`PAGE=67` must already be on that step. `FORCE=1` re-scans.",
            "",
            "## Pages to scan",
            "",
        ]
        for step, sources in report["steps"].items():
            lines.append(f"### {step}")
            lines.append("")
            if not sources:
                lines.append("No pages.")
                lines.append("")
                continue
            for source in sources:
                pages = source["ocrPages"]
                lines.append(
                    f"- `{source['sourceId']}` ({source['ref']}): "
                    f"{len(pages)} pages, {_ranges(pages)}"
                )
            lines.append("")
        lines.extend(["## Not scanned", ""])
        for row in report["skipped"]:
            lines.append(f"- `{row['sourceId']}` {row['pages']}: {row['reason']}")
        lines.append("")
        return "\n".join(lines)


def _ranges(pages: list[int]) -> str:
    if not pages:
        return ""
    ordered = sorted(set(pages))
    start = ordered[0]
    end = ordered[0]
    chunks: list[str] = []
    for page in ordered[1:]:
        if page == end + 1:
            end = page
            continue
        chunks.append(f"{start}" if start == end else f"{start}-{end}")
        start = end = page
    chunks.append(f"{start}" if start == end else f"{start}-{end}")
    return ", ".join(chunks)
