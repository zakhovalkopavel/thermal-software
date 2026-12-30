"""
heat_treatment_ocr.solution_page_ocr — Surya of one solution-handbook step.

Each book has one dump directory. A later step appends pages and does not
rescan a ``page-NNNN.txt`` that is already there. ``PAGE=`` must be on the
step. The selection file records every mapped page of that book, not the
one-page smoke.

Refs:
  docs/scripts/OCR_POLICY.md
  docs/scripts/heat-treatment/SOLUTION_PAGE_MAP.md
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from heat_treatment_ocr.paths import ocr_write_target, sources_root
from heat_treatment_ocr.solution_page_survey import SolutionPageSurvey


class SolutionPageOcr:
    """Run page-ocr for the sources named by one step."""

    STEPS = ("coefficients", "surface-tension", "thermal-conductivity", "equilibria")

    @staticmethod
    def page_map_path(root: Path | None = None) -> Path:
        return SolutionPageSurvey.default_dest(root) / "page-map.json"

    @staticmethod
    def load_step(page_map: Path, step: str) -> list[dict]:
        if step not in SolutionPageOcr.STEPS:
            raise ValueError(
                f"unknown step {step!r}. Choose one of {', '.join(SolutionPageOcr.STEPS)}."
            )
        if not page_map.is_file():
            raise FileNotFoundError(
                f"missing page map: {page_map}. Run make heat-treatment-solution-pages first."
            )
        payload = json.loads(page_map.read_text(encoding="utf-8"))
        sources = payload.get("steps", {}).get(step) if isinstance(payload, dict) else None
        if not isinstance(sources, list) or not sources:
            raise ValueError(f"{page_map} has no pages for step {step}")
        return sources

    @staticmethod
    def mapped_pages(page_map: Path, source_id: str) -> list[int]:
        """Every step's pages for one book, so a smoke run does not shrink the selection."""
        payload = json.loads(page_map.read_text(encoding="utf-8"))
        pages: set[int] = set()
        steps = payload.get("steps", {}) if isinstance(payload, dict) else {}
        for sources in steps.values():
            if not isinstance(sources, list):
                continue
            for source in sources:
                if source.get("sourceId") != source_id:
                    continue
                for page in source.get("ocrPages", []):
                    if isinstance(page, int) and page >= 1:
                        pages.add(page)
        if not pages:
            raise ValueError(f"{page_map} has no pages for {source_id}")
        return sorted(pages)

    @staticmethod
    def resolve_pages(mapped: list[int], override: list[int], source_id: str) -> list[int]:
        if not override:
            return list(mapped)
        chosen = sorted(set(override))
        allowed = set(mapped)
        unknown = [page for page in chosen if page not in allowed]
        if unknown:
            raise ValueError(
                f"pages not on {source_id} for this step: {unknown}. The step lists {len(mapped)} pages."
            )
        return chosen

    @staticmethod
    def ocr_script() -> Path:
        return Path(__file__).resolve().parent.parent / "scripts" / "heat_treatment_page_ocr.py"

    @staticmethod
    def command(
        *,
        python: str,
        source: Path,
        report_dir_path: Path,
        source_id: str,
        ref: str,
        pages: list[int],
        dpi: int | None = None,
        force: bool = False,
        quant: str | None = None,
        ocr_dirname: str = "OCR",
    ) -> list[str]:
        cmd = [
            python,
            str(SolutionPageOcr.ocr_script()),
            "--source",
            str(source),
            "--report-dir",
            str(report_dir_path),
            "--ocr-dirname",
            ocr_dirname,
            "--source-id",
            source_id,
            "--ref",
            ref,
        ]
        for page in pages:
            cmd.extend(["--page", str(page)])
        if dpi is not None:
            cmd.extend(["--dpi", str(dpi)])
        if force:
            cmd.append("--force")
        if quant:
            cmd.extend(["--quant", quant])
        return cmd

    @staticmethod
    def write_selection(report_path: Path, source: Path, source_id: str, ref: str, pages: list[int]) -> Path:
        report_path.mkdir(parents=True, exist_ok=True)
        path = report_path / "page-selections.json"
        path.write_text(
            json.dumps(
                {
                    "sourceId": source_id,
                    "ref": ref,
                    "source": str(source),
                    "images": [],
                    "pdfPages": pages,
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
        return path

    @staticmethod
    def run(
        *,
        page_map: Path,
        step: str,
        override: list[int],
        dpi: int | None = None,
        force: bool = False,
        quant: str | None = None,
        root: Path | None = None,
    ) -> int:
        sources = SolutionPageOcr.load_step(page_map, step)
        exit_code = 0
        used_override = set()
        for source in sources:
            source_id = str(source["sourceId"])
            mapped = [int(page) for page in source["ocrPages"]]
            if override:
                chosen = sorted(set(override) & set(mapped))
                if not chosen:
                    continue
                used_override.update(chosen)
            else:
                chosen = mapped
            pdf = sources_root(root) / str(source["pdfRel"])
            if not pdf.is_file():
                print(f"missing pdf: {pdf}", file=sys.stderr)
                return 1
            group, ocr_dirname = ocr_write_target(source_id, root)
            dump = group / ocr_dirname
            full_map = SolutionPageOcr.mapped_pages(page_map, source_id)
            SolutionPageOcr.write_selection(dump, pdf, source_id, str(source["ref"]), full_map)
            cmd = SolutionPageOcr.command(
                python=sys.executable,
                source=pdf,
                report_dir_path=group,
                source_id=source_id,
                ref=str(source["ref"]),
                pages=chosen,
                dpi=dpi,
                force=force,
                quant=quant,
                ocr_dirname=ocr_dirname,
            )
            print(
                f"step={step} source={source_id} pages={len(chosen)} mapped={len(mapped)} report={dump}",
                flush=True,
            )
            code = int(subprocess.call(cmd))
            if code != 0:
                exit_code = code
        if override and used_override != set(override):
            missing = sorted(set(override) - used_override)
            print(f"pages not on step {step}: {missing}", file=sys.stderr)
            return 1
        return exit_code
