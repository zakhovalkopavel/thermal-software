"""Orchestrate OCR → promoted heat-treatment datasets.

Refs:
  [86] ConcentrativePropertiesHandbook
  [87] FrenchHamill1929
  [88] Grabov2014
  [89] KobaskoHtFundamentals
  [90] Kobasko2022Contemporary
  [92] Conde2014
  [93] Kutateladze1979
  [21] Mikheev1977
  [94] KobaskoIq2Salt
  [95] Kobasko2022Powder
  [97] Zemaitis1986
  [181] BritoRamosResende2018
  [182] BritoRamosResende2019
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from heat_treatment_data.brito_cooling_curves import BritoCoolingCurves
from heat_treatment_data.parse_a2 import group_by_salt, parse_a2_ocr
from heat_treatment_data.parse_a3_special_points import parse_a3_special_points
from heat_treatment_data.parse_b7_qcr1 import parse_b7_qcr1
from heat_treatment_data.parse_b8_ms_carbon import parse_b8_ms_carbon
from heat_treatment_data.parse_boiling_constants import parse_boiling_constants
from heat_treatment_data.parse_conde import parse_conde_ocr
from heat_treatment_data.parse_conde_equilibrium import parse_conde_equilibrium
from heat_treatment_data.parse_french_hamill import (
    group_by_quenchant,
    parse_french_hamill,
)
from heat_treatment_data.parse_grabov import parse_grabov
from heat_treatment_data.parse_kobasko_params import (
    parse_b6_table1_htc_ratio,
    parse_b6_table2_french_spheres,
    parse_b6_table6_kf,
    parse_b6_table7_htc,
    parse_b8_omega_bi,
    table_to_json,
)
from heat_treatment_data.paths import (
    ocr_job_dir,
    processed_dir,
    repo_root,
    solution_source_dir,
)
from heat_treatment_data.solution_compound_files import SolutionCompoundFiles
from heat_treatment_data.zemaitis_parameter_tables import ZemaitisParameterTables
from heat_treatment_data.writers import (
    PROMOTED_KINDS,
    clear_kind_dir,
    load_or_empty_index,
    replace_kind_entries,
    write_index,
    write_record,
)


def build_datasets(root: Path | None = None) -> dict[str, Any]:
    """Parse clean OCR tables and write ``shared/processed/heat-treatment``."""
    base = root or repo_root()
    out = processed_dir(base)
    out.mkdir(parents=True, exist_ok=True)

    for kind in PROMOTED_KINDS:
        clear_kind_dir(out, kind)

    index = load_or_empty_index(out)
    summary: dict[str, Any] = {"counts": {}, "warnings": []}

    # --- B20 Brito vegetable-oil logger cooling curves ---
    BritoCoolingCurves.promote(base, out, index, summary)

    # --- A2 quenchant properties (one file per salt) ---
    a2_dir = ocr_job_dir("a2-concentrative-properties", base)
    a2_docs = group_by_salt(parse_a2_ocr(a2_dir))
    prop_entries: dict[str, dict] = {}
    for doc in a2_docs:
        meta = write_record(
            out,
            "water-salt-solution",
            doc,
            label=f"A2 {doc['quenchant']} ({len(doc['rows'])} rows)",
        )
        prop_entries[doc["id"]] = meta
    replace_kind_entries(index, "water-salt-solution", prop_entries)
    summary["counts"]["water-salt-solution"] = len(prop_entries)
    summary["counts"]["water-salt-solution-rows"] = sum(len(d["rows"]) for d in a2_docs)

    # --- Cooling-time tables (B10 + B11 + B6 Table 2), one file per quenchant ---
    cooling_entries: dict[str, dict] = {}
    cooling_records = []
    cooling_records.extend(parse_french_hamill(ocr_job_dir("b10-french-hamill", base)))
    cooling_records.extend(parse_grabov(ocr_job_dir("b11-grabov-brines", base)))
    cooling_records.extend(
        parse_b6_table2_french_spheres(ocr_job_dir("b6-kobasko-ht-fundamentals", base))
    )
    cooling_docs = group_by_quenchant(cooling_records)
    for doc in cooling_docs:
        meta = write_record(
            out,
            "quench-cooling-time-table",
            doc,
            label=f"{doc['quenchant']} ({len(doc['rows'])} rows)",
        )
        cooling_entries[doc["id"]] = meta
    replace_kind_entries(index, "quench-cooling-time-table", cooling_entries)
    summary["counts"]["quench-cooling-time-table"] = len(cooling_entries)
    summary["counts"]["quench-cooling-time-table-rows"] = sum(
        len(d["rows"]) for d in cooling_docs
    )

    # --- A3 special points + saturated boiling (measured tables; curves later) ---
    spe_entries: dict[str, dict] = {}
    spe_docs = parse_a3_special_points()
    for doc in spe_docs:
        meta = write_record(
            out,
            "solution-phase-equilibrium",
            doc,
            label=f"A3 {doc['solute']} {doc['branch']}",
        )
        spe_entries[doc["id"]] = meta
    replace_kind_entries(index, "solution-phase-equilibrium", spe_entries)
    summary["counts"]["solution-phase-equilibrium"] = len(spe_entries)

    # --- Model parameters (B6 + B7 + B8 + B1/B2 boiling), one file per parameter ---
    param_entries: dict[str, dict] = {}
    b6 = ocr_job_dir("b6-kobasko-ht-fundamentals", base)
    b8 = ocr_job_dir("b8-contemporary-methods", base)
    param_tables = []
    param_tables.extend(parse_b6_table1_htc_ratio(b6))
    param_tables.extend(parse_b6_table6_kf(b6))
    param_tables.extend(parse_b6_table7_htc(b6))
    param_tables.extend(parse_b8_omega_bi(b8))
    param_tables.extend(
        parse_b8_ms_carbon(ocr_job_dir("b8-basics-powder", base))
    )
    param_tables.extend(
        parse_boiling_constants(
            ocr_job_dir("b1-kutateladze-1979", base),
            ocr_job_dir("b2-mikheev", base),
        )
    )
    param_tables.extend(parse_b7_qcr1(ocr_job_dir("b7-iq2-salt-solutions", base)))
    param_docs = [table_to_json(t) for t in param_tables]
    param_docs.sort(key=lambda d: d["id"])
    for doc in param_docs:
        meta = write_record(
            out,
            "quenchant-model-parameter",
            doc,
            label=f"{doc['parameter']} ({len(doc['rows'])} rows)",
        )
        param_entries[doc["id"]] = meta
    replace_kind_entries(index, "quenchant-model-parameter", param_entries)
    summary["counts"]["quenchant-model-parameter"] = len(param_entries)
    summary["counts"]["quenchant-model-parameter-rows"] = sum(
        len(d["rows"]) for d in param_docs
    )

    # --- A1 Conde: one file per compound under shared/processed/solution/ ---
    a1 = ocr_job_dir("a1-conde", base)
    if a1.is_dir():
        conde_docs = parse_conde_ocr(a1)
        conde_docs.extend(parse_conde_equilibrium(a1))
        summary["counts"]["conde2014"] = SolutionCompoundFiles.write(
            solution_source_dir("conde2014", base),
            conde_docs,
            "Conde2014",
        )
    else:
        summary["warnings"].append("a1-conde OCR not present; Conde compounds left unchanged")

    # --- A10 Zemaitis: one file per compound ---
    zemaitis_ocr = ocr_job_dir("zemaitis-1986", base)
    if zemaitis_ocr.is_dir():
        summary["counts"]["zemaitis1986"] = SolutionCompoundFiles.write(
            solution_source_dir("zemaitis1986", base),
            ZemaitisParameterTables.parse_dir(zemaitis_ocr),
            "Zemaitis1986",
        )
    else:
        summary["warnings"].append(
            "zemaitis-1986 OCR not present; parameter tables skipped"
        )

    compound_entries: dict[str, dict] = {}
    for source_dir in ("conde2014", "zemaitis1986"):
        compound_entries.update(
            SolutionCompoundFiles.index_entries(
                solution_source_dir(source_dir, base),
                source_dir,
            )
        )
    replace_kind_entries(index, "solution-compound", compound_entries)
    summary["counts"]["solution-compound"] = len(compound_entries)

    write_index(out, index)
    summary["processedDir"] = str(out)
    summary["total"] = sum(summary["counts"].values())
    return summary
