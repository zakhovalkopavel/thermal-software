"""
Tests for Algorithm 2 Arrhenius isokinetic T.

Refs: [74] NSRDS21 (form); [76] ICTAC2022 (k*). Numeric fixtures exercise the formula only;
catalogue coefficients come from OCR'd NSRDS-21 rows, not from these fixtures.
"""
from __future__ import annotations

import math

import pytest

from decomposition_estimation.arrhenius_isokinetic import ArrheniusIsokinetic
from decomposition_estimation.constants.isokinetic import ISOKINETIC_RATE_S
from decomposition_estimation.nsrds21_table import Nsrds21Table


def test_isokinetic_temperature_matches_arrhenius_inversion() -> None:
    # log10 A = 13.5 → A = 10^13.5; E = 50 kcal/mol (fixture for algebra, not a sheet row)
    T = ArrheniusIsokinetic.temperature_K(log10_A_s=13.5, E_kcal_mol=50.0, k_s=ISOKINETIC_RATE_S)
    A = 10.0 ** 13.5
    Ea = 50.0 * 4184.0
    expected = Ea / (8.314462618 * math.log(A / ISOKINETIC_RATE_S))
    assert T == pytest.approx(expected, rel=1e-12)
    assert T > 0


def test_rejects_non_positive_k() -> None:
    with pytest.raises(ValueError):
        ArrheniusIsokinetic.temperature_K(log10_A_s=13.0, E_kcal_mol=40.0, k_s=0.0)


def test_empty_nsrds21_table_has_no_rows(tmp_path) -> None:
    path = tmp_path / "empty.json"
    path.write_text('{"ref": "NSRDS21", "entries": []}\n', encoding="utf-8")
    table = Nsrds21Table(path)
    assert table.rows == []
    assert table.match_compound(compound_id="x", cas=None, formula=None, name=None) == []
