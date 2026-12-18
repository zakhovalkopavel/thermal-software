"""Reject OCR caption rows that are not solute formulas."""

from solution_data.formula_filter import FormulaFilter


def test_rejects_continued_caption() -> None:
    assert not FormulaFilter.is_solute("(Continued)")
    assert not FormulaFilter.is_solute("continued")


def test_accepts_real_formulas() -> None:
    assert FormulaFilter.is_solute("NaCl")
    assert FormulaFilter.is_solute("AgClO4")
    assert FormulaFilter.is_solute("(NH4)2SO4")
    assert FormulaFilter.is_solute("(HOC2H4)4NBr")
