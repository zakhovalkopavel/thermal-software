"""
decomposition_estimation.compound_estimate_writer — Write estimatedDecompositionTemperature.

Algorithms:
  2 — NSRDS-21 Arrhenius isokinetic T
  3 — Stern equilibrium T at P*

Always writes when a sourced match exists, including when experimental
decompositionTemperature is already present. Competing sourced channels → lowest T.
Updates ``index.json`` property/ref lists for written compounds.

Value shape::

    {
      "value": 464,                 # kelvin, rounded
      "method": "nsrds21Arrhenius",
      "reaction": "Nitritoethane (ethyl nitrite)",
      "ref": ["NSRDS21", 466]
    }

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

_PROPERTY = "estimatedDecompositionTemperature"


@dataclass
class EstimateWriteReport:
    scanned: int = 0
    written: int = 0
    skipped_no_match: int = 0
    skipped_unchanged: int = 0
    written_arrhenius: int = 0
    written_stern: int = 0
    errors: list[str] = field(default_factory=list)


@dataclass
class _Candidate:
    T_K: float
    method: str
    reaction: str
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
        compounds: dict[str, Any] = index.setdefault("compounds", {})
        index_dirty = False
        for compound_id, meta in compounds.items():
            report.scanned += 1
            try:
                outcome, method, ref_key = self._apply_one(
                    compound_id, meta, dry_run=dry_run,
                )
            except Exception as exc:  # noqa: BLE001 — collect and continue catalogue walk
                report.errors.append(f"{compound_id}\t{exc}")
                continue
            if outcome == "written":
                report.written += 1
                if method == "nsrds21Arrhenius":
                    report.written_arrhenius += 1
                elif method == "sternEquilibrium":
                    report.written_stern += 1
                if CompoundEstimateWriter._touch_index_meta(
                    meta, method=method, ref_key=ref_key,
                ):
                    index_dirty = True
            elif outcome == "unchanged":
                report.skipped_unchanged += 1
            else:
                report.skipped_no_match += 1
        if index_dirty and not dry_run:
            self.index_path.write_text(
                json.dumps(index, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        return report

    def _apply_one(
        self,
        compound_id: str,
        meta: dict[str, Any],
        *,
        dry_run: bool,
    ) -> tuple[str, Optional[str], Optional[str]]:
        formulas = [
            f
            for f in (
                meta.get("displayFormula"),
                meta.get("formula"),
                meta.get("hill"),
            )
            if f
        ]
        names = [meta.get("name"), *(meta.get("synonyms") or [])]
        cas = meta.get("cas")
        candidates: list[_Candidate] = []

        for row in self.nsrds21.match_compound(
            compound_id=compound_id,
            cas=cas,
            formulas=formulas,
            names=names,
        ):
            candidates.append(self._from_arrhenius(row))

        for row in self.stern.match_compound(
            compound_id=compound_id,
            cas=cas,
            formulas=formulas,
            names=names,
        ):
            candidates.append(self._from_stern(row))

        if not candidates:
            return "none", None, None

        best = min(candidates, key=lambda c: c.T_K)
        ref_key = str(best.ref[0]) if best.ref else None
        rel = meta["file"]
        path = self.compound_root / rel
        doc = json.loads(path.read_text(encoding="utf-8"))
        entry_key = meta["entry"]
        entry = doc["entries"][entry_key]
        props = entry.setdefault("properties", {})
        new_rows = [CompoundEstimateWriter._value_row(best)]
        existing = props.get(_PROPERTY) or []
        if json.dumps(existing, sort_keys=True) == json.dumps(new_rows, sort_keys=True):
            return "unchanged", best.method, ref_key

        props[_PROPERTY] = new_rows
        if not dry_run:
            path.write_text(
                json.dumps(doc, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        return "written", best.method, ref_key

    @staticmethod
    def _value_row(best: _Candidate) -> dict[str, Any]:
        return {
            "value": int(round(best.T_K)),
            "method": best.method,
            "reaction": best.reaction,
            "ref": best.ref,
        }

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
            reaction=(row.name or row.reaction_id),
            ref=[RefKey.NSRDS21.value, row.page],
        )

    @staticmethod
    def _from_stern(row: SternEquilibriumRow) -> _Candidate:
        reaction = row.reaction or (
            f"{row.formula} decomposition" if row.formula else row.salt_id
        )
        return _Candidate(
            T_K=row.T_K,
            method="sternEquilibrium",
            reaction=reaction,
            ref=[row.ref, row.page],
        )

    @staticmethod
    def _touch_index_meta(
        meta: dict[str, Any],
        *,
        method: Optional[str],
        ref_key: Optional[str],
    ) -> bool:
        dirty = False
        props = meta.setdefault("properties", [])
        if _PROPERTY not in props:
            props.append(_PROPERTY)
            props.sort()
            dirty = True
        refs = meta.setdefault("refs", [])
        tag = ref_key
        if not tag:
            if method == "nsrds21Arrhenius":
                tag = RefKey.NSRDS21.value
            elif method == "sternEquilibrium":
                tag = RefKey.SternNSRDS30.value
        if tag and tag not in refs:
            refs.append(tag)
            refs.sort()
            dirty = True
        return dirty
