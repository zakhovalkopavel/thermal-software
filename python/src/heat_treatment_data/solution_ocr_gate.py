"""
heat_treatment_data.solution_ocr_gate — Surya pages required before a dataset write.

A missing ``page-NNNN.txt`` is ``missing_ocr``. The Tesseract draft is never
an input.

Refs:
  docs/scripts/OCR_POLICY.md
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

from heat_treatment_ocr.paths import report_dir


class MissingOcr(FileNotFoundError):
    """One or more mapped pages have no Surya dump."""

    def __init__(self, step: str, missing: list[tuple[str, int]]) -> None:
        self.step = step
        self.missing = missing
        preview = ", ".join(f"{source}:{page}" for source, page in missing[:12])
        suffix = "" if len(missing) <= 12 else f" (+{len(missing) - 12} more)"
        super().__init__(
            "missing_ocr: "
            f"{preview}{suffix}. "
            f"Run: make heat-treatment-solution-ocr STEP={step} BACKEND=modal"
        )


class SolutionOcrGate:
    """Load Surya text for one step. Refuse the orientation draft."""

    @staticmethod
    def collect(page_map: Path, step: str, root: Path | None = None) -> list[dict]:
        payload = json.loads(page_map.read_text(encoding="utf-8"))
        sources = payload.get("steps", {}).get(step)
        if not isinstance(sources, list) or not sources:
            raise ValueError(f"{page_map} has no pages for step {step}")
        described: dict[tuple[str, int], list[dict]] = defaultdict(list)
        for row in payload.get("pages", []):
            if row.get("step") == step:
                described[(row["sourceId"], row["pdfPage"])].append(row)
        missing: list[tuple[str, int]] = []
        loaded: list[dict] = []
        for source in sources:
            source_id = str(source["sourceId"])
            ocr_dir = report_dir(root) / source_id / "ocr"
            if "tesseract-draft" in ocr_dir.parts:
                raise ValueError(f"refusing Tesseract draft as dataset text: {ocr_dir}")
            for page in source["ocrPages"]:
                path = ocr_dir / f"page-{int(page):04d}.txt"
                if not path.is_file() or path.stat().st_size == 0:
                    missing.append((source_id, int(page)))
                    continue
                text = path.read_text(encoding="utf-8")
                metas = described.get((source_id, int(page))) or [{}]
                for meta in metas:
                    loaded.append({
                        "sourceId": source_id,
                        "ref": str(source["ref"]),
                        "page": int(page),
                        "role": meta.get("role", ""),
                        "topic": meta.get("topic", ""),
                        "text": text,
                    })
        if missing:
            raise MissingOcr(step, missing)
        return loaded
