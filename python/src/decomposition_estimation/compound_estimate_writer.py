"""
decomposition_estimation.compound_estimate_writer — Write estimatedDecompositionTemperature.

Algorithms:
  2 — NSRDS-21 Arrhenius isokinetic T
  3 — Stern equilibrium T at P*

Always writes when a sourced match exists, including when experimental
decompositionTemperature is already present. Competing sourced channels → lowest T.

Refs: [74] NSRDS21; [76] ICTAC2022; [77] SternNSRDS7; [78] SternNSRDS30
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Optional

from decomposition_estimation.arrhenius_isokinetic import ArrheniusIsokinetic
from decomposition_estimation.constants.isokinetic import ISOKINETIC_RATE_S
from decomposition_estimation.nsrds21_table import Nsrds21ArrheniusRow, Nsrds21Table
from decomposition_estimation.stern_table import SternEquilibriumRow, SternTable
from references import RefKey


@dataclass
class EstimateWriteReport:
    scanned: int = 0
    written: int = 0
    skipped_no_match: int = 0
    written_arrhenius: int = 0
    written_stern: int = 0
    errors: list[str] = field(default_factory=list)


@dataclass
class _Candidate:
    T_K: float
    method: str
    citation: str
    ref: list[Any]


class CompoundEstimateWriter:
    """Offline applicator: NSRDS-21 + Stern → estimatedDecompositionTemperature."""

    def __init__(
        self,
        *,
        index_path: Path,
        compound_root: Path,
        nsrds21: Nsrds21Table,
        stern: SternTable | None = None,
    ) -> None:
        self.index_path = index_path
        self.compound_root = compound_root
        self.nsrds21 = nsrds21
        self.stern = stern or SternTable(paths=[])

    def run(self, *, dry_run: bool = False) -> EstimateWriteReport:
        report = EstimateWriteReport()
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        compounds: dict[str, Any] = index.get("compounds") or {}
        for compound_id, meta in compounds.items():
            report.scanned += 1
            try:
                wrote, method = self._apply_one(compound_id, meta, dry_run=dry_run)
            except Exception as exc:  # noqa: BLE001 — collect and continue catalogue walk
                report.errors.append(f"{compound_id}\t{exc}")
                continue
            if wrote:
                report.written += 1
                if method == "nsrds21Arrhenius":
                    report.written_arrhenius += 1
                elif method == "sternEquilibrium":
                    report.written_stern += 1
            else:
                report.skipped_no_match += 1
        return report

    def _apply_one(
        self,
        compound_id: str,
        meta: dict[str, Any],
        *,
        dry_run: bool,
    ) -> tuple[bool, Optional[str]]:
        formula = meta.get("hill") or meta.get("displayFormula")
        cas = meta.get("cas")
        name = meta.get("name")
        candidates: list[_Candidate] = []

        for row in self.nsrds21.match_compound(
            compound_id=compound_id,
            cas=cas,
            formula=formula,
            name=name,
        ):
            candidates.append(self._from_arrhenius(row))

        for row in self.stern.match_compound(
            compound_id=compound_id,
            cas=cas,
            formula=formula,
            name=name,
        ):
            candidates.append(self._from_stern(row))

        if not candidates:
            return False, None

        best = min(candidates, key=lambda c: c.T_K)
        rel = meta["file"]
        path = self.compound_root / rel
        doc = json.loads(path.read_text(encoding="utf-8"))
        entry_key = meta["entry"]
        entry = doc["entries"][entry_key]
        props = entry.setdefault("properties", {})
        props["estimatedDecompositionTemperature"] = [
            {
                "value": best.T_K,
                "citation": best.citation,
                "ref": best.ref,
            }
        ]
        if not dry_run:
            path.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return True, best.method

    @staticmethod
    def _from_arrhenius(row: Nsrds21ArrheniusRow) -> _Candidate:
        T = ArrheniusIsokinetic.temperature_K(
            log10_A_s=row.log10_A_s,
            E_kcal_mol=row.E_kcal_mol,
            k_s=ISOKINETIC_RATE_S,
        )
        return _Candidate(
            T_K=T,
            method="nsrds21Arrhenius",
            citation=(
                f"nsrds21Arrhenius; reaction={row.reaction_id}; "
                f"log10A={row.log10_A_s}; E_kcal_mol={row.E_kcal_mol}; "
                f"k={ISOKINETIC_RATE_S} s^-1"
            ),
            ref=[RefKey.NSRDS21.value, row.page, "nsrds21Arrhenius"],
        )

    @staticmethod
    def _from_stern(row: SternEquilibriumRow) -> _Candidate:
        return _Candidate(
            T_K=row.T_K,
            method="sternEquilibrium",
            citation=(
                f"sternEquilibrium; salt={row.salt_id}; "
                f"P*={row.P_star_atm} atm; reaction={row.reaction or ''}"
            ),
            ref=[row.ref, row.page, "sternEquilibrium", f"P*={row.P_star_atm}"],
        )
