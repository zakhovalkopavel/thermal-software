"""Modal/local page-ocr jobs for quench and salt-solution source pool.

Refs:
  See docs/plans/QUENCH_SOURCE_PICKLIST.md (A1–A9, B1–B19).
  Local file map: tmp/source_pool_register.md (untracked).
"""

from heat_treatment_ocr.ocr_jobs import OCR_JOBS, PRIORITY_ORDER, OcrJob
from heat_treatment_ocr.source_formula_index import SourceFormulaIndex
from heat_treatment_ocr.solution_page_ocr import SolutionPageOcr
from heat_treatment_ocr.solution_page_survey import SolutionPageSurvey
from heat_treatment_ocr.zemaitis_page_ocr import ZemaitisPageOcr
from heat_treatment_ocr.zemaitis_page_survey import ZemaitisPageSurvey

__all__ = [
    "OCR_JOBS",
    "PRIORITY_ORDER",
    "OcrJob",
    "SourceFormulaIndex",
    "SolutionPageOcr",
    "SolutionPageSurvey",
    "ZemaitisPageOcr",
    "ZemaitisPageSurvey",
]
