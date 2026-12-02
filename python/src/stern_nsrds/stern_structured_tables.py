"""Header-aware Stern tables → typed JSON records (no invented columns).

Density: Phase ``c`` = condensed (solid), ``l`` = liquid; T, d, references.
Transitions: phase change, T(K), ΔH, references.
Free-energy / decomposition: Stern’s seven columns
``T | oxide fef | salt fef | Δfef | ΔG | log K | K``.
For carbonate reactions Stern sets ``K = P(gas)``; there is **no** separate
``P_atm`` column in the source table — do not invent one in the dataset.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from typing import Any, Optional

from stern_nsrds.parse_salt_sections import EquilibriumPoint
from stern_nsrds.stern_json_values import SternJsonValues

_PHASE_LEGEND = {
    "c": "condensed (solid)",
    "l": "liquid",
}
_DENSITY_UNIT = re.compile(
    r"^\s*(?P<v>[+-]?\d+(?:\.\d+)?)\s*(?P<u>g\s*m[lL](?:\s*-?\s*1)?|g\s*cm(?:\s*-?\s*3)?|"
    r"gcm-3|g ml-1)?\s*$",
    re.I,
)
_T_UNC = re.compile(
    r"^\s*(?P<t>\d+(?:\.\d+)?)\s*(?:±|\+/-|\\pm)?\s*(?P<u>\d+(?:\.\d+)?)?\s*$"
)
_ARROW = re.compile(r"\\rightarrow|→|->")


class SternStructuredTables:
    """Parse OCR table rows into schema-faithful Stern records."""

    @staticmethod
    def attach_to_section(section: Any) -> None:
        """Fill ``density``, ``transitions``, ``thermodynamic_data``, ``decomposition``."""
        blocks = getattr(section, "ocr_blocks", None) or []
        density = SternStructuredTables.parse_density(blocks)
        transitions = SternStructuredTables.parse_transitions(blocks)
        thermo = SternStructuredTables.parse_thermodynamic_data(blocks)
        raw_points = getattr(section, "table", None) or []
        points = [
            p
            for p in raw_points
            if hasattr(p, "T_K") and hasattr(p, "logK")
        ]
        decomp = SternStructuredTables.parse_decomposition(
            blocks,
            formula=getattr(section, "formula", None),
            reaction=getattr(section, "reaction", None),
            K_equals=getattr(section, "K_equals", None),
            points=points,
        )
        if getattr(section, "kind", None) == "gas":
            gas_fe = SternStructuredTables.parse_gas_free_energy(
                blocks,
                formula=getattr(section, "formula", None),
                reaction=getattr(section, "reaction", None),
            )
            if gas_fe and gas_fe.get("records"):
                if decomp and decomp.get("records"):
                    decomp["gas_free_energy"] = gas_fe
                else:
                    decomp = gas_fe
        section.density = density
        section.transitions = transitions
        section.thermodynamic_data = thermo
        section.decomposition = decomp
        if decomp and decomp.get("records"):
            if decomp.get("kind") == "gas_free_energy":
                # Keep typed gas rows on ``table`` (not salt EquilibriumPoints).
                section.table = list(decomp["records"])
            else:
                # Top-level ``table`` = Stern free-energy rows (no invented P_atm).
                section.table = SternStructuredTables.points_from_decomp_records(
                    decomp["records"]
                )

    @staticmethod
    def density_rows_with_units(rows: list[list[Any]]) -> list[list[Any]]:
        """Rewrite density rows: numeric ``d``, optional ``d_unit``, optional note.

        Examples:
          ``2.533 g ml-1`` → ``[phase, T, 2.533, "g ml-1", null, refs]``
          ``4.308 (x-ray)`` → ``[phase, T, 4.308, null, "x-ray", refs]``
        """
        if not rows:
            return rows
        out: list[list[Any]] = []
        body = False
        last_unit: Optional[str] = None
        for row in rows:
            if not row:
                out.append(row)
                continue
            head0 = str(row[0]).casefold() if row[0] is not None else ""
            head1 = str(row[1]).casefold() if len(row) > 1 and row[1] is not None else ""
            if head0 == "phase" or (
                len(row) >= 3
                and head1.startswith("t")
                and str(row[2]).casefold() == "d"
            ):
                out.append(["Phase", "T", "d", "d_unit", "d_note", "References"])
                body = True
                continue
            if not body:
                out.append(row)
                continue
            # Already fully split (6 cols)
            if len(row) >= 6 and isinstance(row[2], (int, float)):
                out.append(row)
                if isinstance(row[3], str) and row[3]:
                    last_unit = row[3]
                continue
            cells = list(row) + [None] * max(0, 4 - len(row))
            p_raw, t_raw, d_raw, ref_raw = cells[0], cells[1], cells[2], cells[3]
            # 5-col intermediate: phase, T, d, d_unit, refs
            if len(row) == 5 and isinstance(row[2], (int, float)):
                d_val = float(row[2])
                d_unit = row[3] if isinstance(row[3], str) and row[3] else None
                d_note = None
                ref_raw = row[4]
            else:
                d_val, d_unit, d_note = SternStructuredTables._split_density(d_raw)
            if d_unit:
                last_unit = d_unit
            elif d_val is not None and last_unit and d_note is None:
                d_unit = last_unit
            out.append([p_raw, t_raw, d_val, d_unit, d_note, ref_raw])
        return out

    @staticmethod
    def parse_density(blocks: list[dict[str, Any]]) -> Optional[dict[str, Any]]:
        block = next((b for b in blocks if b.get("role") == "density_table"), None)
        if not block:
            return None
        # Ensure ocr_blocks rows also expose numeric d + d_unit (+ note)
        if block.get("rows"):
            block["rows"] = SternStructuredTables.density_rows_with_units(
                list(block["rows"])
            )
        rows = block.get("rows") or []
        title = "Density"
        body_start = 0
        for i, row in enumerate(rows):
            joined = " ".join(str(c) for c in row if c is not None)
            if re.search(r"Density\s+of", joined, re.I):
                title = SternJsonValues.detex(joined)
                body_start = i + 1
            if row and str(row[0]).casefold() == "phase":
                body_start = i + 1
                break
        records: list[dict[str, Any]] = []
        phase: Optional[str] = None
        phase_detail: Optional[str] = None
        refs: Any = None
        last_unit: Optional[str] = None
        for row in rows[body_start:]:
            if not row or len(row) < 3:
                continue
            cells = list(row) + [None] * (6 - len(row))
            p_raw, t_raw, d_raw, unit_raw, note_raw, ref_raw = cells[:6]
            parsed_phase = SternStructuredTables._parse_density_phase(p_raw)
            if parsed_phase is not None:
                phase, phase_detail = parsed_phase
            elif p_raw is not None and str(p_raw).strip() != "":
                # Skip junk caption leftovers
                continue
            if t_raw is None:
                continue
            try:
                T = float(t_raw)
            except (TypeError, ValueError):
                continue
            d_note: Optional[str] = None
            if isinstance(d_raw, (int, float)):
                d_val = float(d_raw)
                d_unit = (
                    str(unit_raw) if isinstance(unit_raw, str) and unit_raw else None
                )
                if isinstance(note_raw, str) and note_raw.strip():
                    d_note = note_raw.strip()
            else:
                d_val, d_unit, d_note = SternStructuredTables._split_density(d_raw)
                if d_unit is None and isinstance(unit_raw, str) and unit_raw:
                    d_unit = unit_raw
                if d_note is None and isinstance(note_raw, str) and note_raw.strip():
                    d_note = note_raw.strip()
            if d_unit:
                last_unit = d_unit
            elif d_val is not None and last_unit and d_note is None:
                d_unit = last_unit
            if ref_raw not in (None, ""):
                refs = ref_raw
            if phase is None:
                continue
            rec: dict[str, Any] = {
                "phase": phase,
                "phase_label": _PHASE_LEGEND.get(phase, phase),
                "T_K": T,
                "d": d_val,
                "references": refs,
            }
            if phase_detail:
                rec["phase_detail"] = phase_detail
            if d_unit:
                rec["d_unit"] = d_unit
            if d_note:
                rec["d_note"] = d_note
            records.append(rec)
        if not records:
            return None
        fit = next((b.get("text") for b in blocks if b.get("role") == "density_fit"), None)
        out: dict[str, Any] = {
            "title": title,
            "phase_legend": dict(_PHASE_LEGEND),
            "columns": [
                "phase",
                "phase_detail",
                "T_K",
                "d",
                "d_unit",
                "d_note",
                "references",
            ],
            "records": records,
        }
        if fit:
            out["liquid_fit"] = fit
        return out

    @staticmethod
    def _parse_density_phase(
        raw: Any,
    ) -> Optional[tuple[str, Optional[str]]]:
        """``c``, ``l``, or ``c (witherite)`` → ``("c", "witherite")``."""
        if raw is None:
            return None
        s = SternJsonValues.detex(str(raw)).strip()
        if not s:
            return None
        m = re.match(
            r"^(?P<p>[cClLkK])(?:\s*\((?P<paren>[^)]+)\)|\s*,\s*(?P<comma>.+))?\s*$",
            s,
        )
        if not m:
            return None
        code = m.group("p").casefold()
        phase = "l" if code in {"l", "k"} else "c"
        detail = m.group("paren") or m.group("comma")
        if detail:
            detail = detail.strip(" ,;") or None
        return phase, detail

    @staticmethod
    def parse_transitions(blocks: list[dict[str, Any]]) -> Optional[dict[str, Any]]:
        """Parse Transitions tables, including braced forward/reverse T pairs.

        Stern often braces two temperatures (direct → and reverse ←) that share
        the same ΔH and ΔS. OCR leaves a trailing ``}`` on each T cell
        (``1076}`` / ``1023}``).
        """
        heading = next(
            (b for b in blocks if b.get("role") == "transitions_heading"), None
        )
        block = next((b for b in blocks if b.get("role") == "transitions_table"), None)
        if not block:
            return None
        title = (heading or {}).get("text") or "Transitions"
        # Re-parse from HTML when present so arrows/greek survive into rows
        rows = block.get("rows") or []
        if block.get("html"):
            from stern_nsrds.parse_ocr_blocks import OcrBlockParser

            raw_rows = OcrBlockParser._table_rows(str(block["html"]))
            rows = SternJsonValues.rows(raw_rows)
            block["rows"] = rows

        has_delta_S = False
        body_start = 0
        delta_H_unit = "kJ mol-1"
        delta_S_unit = "J mol-1 K-1"
        for i, row in enumerate(rows):
            joined = " ".join(str(c) for c in row if c is not None)
            low = joined.casefold()
            if "phase" in low and "change" in low:
                has_delta_S = "delta s" in low or "Δs" in joined or "deltas" in low.replace(
                    " ", ""
                )
                body_start = i + 1
                continue
            if "mol" in low and body_start and i <= body_start + 1:
                # Unit sub-header under ΔH / ΔS
                units = [SternJsonValues.detex(str(c)) for c in row if c is not None]
                if units:
                    delta_H_unit = units[0]
                if len(units) > 1:
                    delta_S_unit = units[1]
                body_start = i + 1

        records: list[dict[str, Any]] = []
        for row in rows[body_start:]:
            if not row or len(row) < 2:
                continue
            rec = SternStructuredTables._transition_record(
                row, has_delta_S=has_delta_S or len(row) >= 5
            )
            if rec:
                records.append(rec)
        if not records:
            return None
        SternStructuredTables._share_brace_pair_thermo(records)

        # Mirror cleaned rows back into ocr_blocks
        block["rows"] = SternStructuredTables._transitions_rows_export(
            records, has_delta_S=True
        )

        out: dict[str, Any] = {
            "title": title,
            "columns": [
                "phase_change",
                "direction",
                "T_K",
                "T_pair",
                "delta_H",
                "delta_S",
                "references",
            ],
            "delta_H_unit": delta_H_unit,
            "delta_S_unit": delta_S_unit,
            "note": (
                "When Stern braces two temperatures, the upper T is the direct "
                "(→) transition and the lower T is the reverse (←); ΔH and ΔS "
                "apply to both."
            ),
            "records": records,
        }
        return out

    @staticmethod
    def _transition_record(
        row: list[Any], *, has_delta_S: bool
    ) -> Optional[dict[str, Any]]:
        cells = list(row) + [None] * (5 - len(row))
        if has_delta_S and len(row) >= 5:
            phase_raw, t_raw, dh_raw, ds_raw, ref_raw = cells[:5]
        elif has_delta_S and len(row) == 4:
            # Mis-aligned: T, ΔH, ΔS, refs without phase — skip
            phase_raw, t_raw, dh_raw, ds_raw, ref_raw = (
                cells[0],
                cells[1],
                cells[2],
                cells[3],
                None,
            )
            # If first cell looks like a temperature, not a phase
            if isinstance(phase_raw, (int, float)) or (
                isinstance(phase_raw, str) and re.match(r"^\d", phase_raw)
            ):
                return None
        else:
            phase_raw, t_raw, dh_raw, ref_raw = cells[0], cells[1], cells[2], cells[3]
            ds_raw = None
            # 4-col table that is actually Phase, T, ΔH, ΔS (no refs)
            if has_delta_S:
                ds_raw = ref_raw
                ref_raw = None

        if phase_raw is None and t_raw is None:
            return None
        # Drop unit-only echoes
        if isinstance(phase_raw, str) and "mol" in phase_raw.casefold():
            return None

        phase = SternStructuredTables._phase_change(phase_raw)
        T, T_unc = SternStructuredTables._parse_T(t_raw)
        if T is None:
            return None

        def _num(x: Any) -> Optional[float]:
            if x is None or x == "":
                return None
            if isinstance(x, (int, float)):
                return float(x)
            v = SternJsonValues.cell(str(x).rstrip("."))
            return float(v) if isinstance(v, (int, float)) else None

        direction = "forward"
        if phase and ("←" in phase or "\\leftarrow" in str(phase_raw)):
            direction = "reverse"
        elif phase and "→" in phase:
            direction = "forward"

        rec: dict[str, Any] = {
            "phase_change": phase,
            "direction": direction,
            "T_K": T,
            "delta_H": _num(dh_raw),
            "delta_S": _num(ds_raw),
            "references": ref_raw if ref_raw not in (None, "") else None,
        }
        if T_unc is not None:
            rec["T_K_uncertainty"] = T_unc
        return rec

    @staticmethod
    def _share_brace_pair_thermo(records: list[dict[str, Any]]) -> None:
        """Copy ΔH/ΔS/refs from → row onto the following ← row; set T_pair."""
        i = 0
        while i < len(records):
            cur = records[i]
            nxt = records[i + 1] if i + 1 < len(records) else None
            if (
                nxt is not None
                and cur.get("direction") == "forward"
                and nxt.get("direction") == "reverse"
            ):
                pair = [cur["T_K"], nxt["T_K"]]
                for key in ("delta_H", "delta_S", "references"):
                    if nxt.get(key) is None and cur.get(key) is not None:
                        nxt[key] = cur[key]
                cur["T_pair"] = pair
                nxt["T_pair"] = pair
                i += 2
                continue
            i += 1

    @staticmethod
    def _transitions_rows_export(
        records: list[dict[str, Any]], *, has_delta_S: bool
    ) -> list[list[Any]]:
        header = [
            "Phase change",
            "direction",
            "T",
            "T_pair",
            "Delta H",
            "Delta S",
            "References",
        ]
        out: list[list[Any]] = [header]
        for r in records:
            out.append(
                [
                    r.get("phase_change"),
                    r.get("direction"),
                    r.get("T_K"),
                    r.get("T_pair"),
                    r.get("delta_H"),
                    r.get("delta_S"),
                    r.get("references"),
                ]
            )
        return out

    @staticmethod
    def parse_thermodynamic_data(
        blocks: list[dict[str, Any]],
    ) -> Optional[dict[str, Any]]:
        out: dict[str, Any] = {"T_K": 298.15}
        for b in blocks:
            role = b.get("role")
            rows = b.get("rows") or []
            if role == "thermodynamic_data_table":
                recs = SternStructuredTables._species_value_records(rows)
                if recs:
                    out["S"] = {
                        "columns": ["species", "SI", "cal", "references"],
                        "SI_unit": "J mol-1 K-1",
                        "cal_unit": "cal mol-1 K-1",
                        "records": recs,
                    }
            if role == "delta_H" and rows and any(
                "Hf" in str(c) for r in rows[:2] for c in r
            ):
                recs = SternStructuredTables._species_value_records(rows)
                if recs:
                    out["delta_Hf"] = {
                        "columns": ["species", "SI", "cal", "references"],
                        "SI_unit": "kJ mol-1",
                        "cal_unit": "kcal mol-1",
                        "records": recs,
                    }
        if "S" not in out and "delta_Hf" not in out:
            return None
        return out

    @staticmethod
    def parse_gas_free_energy(
        blocks: list[dict[str, Any]],
        *,
        formula: Optional[str],
        reaction: Optional[str],
    ) -> Optional[dict[str, Any]]:
        """Parse CO₂/SO₃ dissociation free-energy tables (no salt oxide columns).

        Typical columns: ``T | A_fef | B_fef | C_fef | Δfef | ΔG`` (K header is
        Kelvin, not equilibrium constant).
        """
        rx = next((b.get("text") for b in blocks if b.get("role") == "reaction"), None)
        dH = None
        for b in blocks:
            if b.get("role") != "delta_H":
                continue
            text = str(b.get("text") or "")
            if "298" in text or "kJ" in text.casefold():
                dH = text
                break
        species = ("CO2", "CO", "O2")
        if formula and formula.upper().startswith("SO"):
            species = ("SO3", "SO2", "O2")
        records: list[dict[str, Any]] = []
        for block in blocks:
            if block.get("role") not in {"table", "equilibrium_table"}:
                continue
            rows = block.get("rows") or []
            if not rows:
                continue
            body = SternStructuredTables._gas_fe_body_rows(rows)
            for cells in body:
                rec = SternStructuredTables._gas_fe_record_from_cells(
                    cells, species=species
                )
                if rec:
                    records.append(rec)
        if not records and not rx and not dH:
            return None
        columns = [
            "T_K",
            f"{species[0]}_fef",
            f"{species[1]}_fef",
            f"{species[2]}_fef",
            "delta_fef",
            "delta_G_kJ",
        ]
        out: dict[str, Any] = {
            "kind": "gas_free_energy",
            "title": f"Dissociation of {formula}" if formula else "Gas dissociation",
            "reaction": reaction or rx,
            "columns": columns,
            "column_units": {
                f"{species[0]}_fef": "J K-1 mol-1",
                f"{species[1]}_fef": "J K-1 mol-1",
                f"{species[2]}_fef": "J K-1 mol-1",
                "delta_fef": "J K-1 mol-1",
                "delta_G_kJ": "kJ mol-1",
            },
            "species": list(species),
            "note": (
                "Gas free-energy table: T and fef for each gas species plus "
                "reaction Δfef and ΔG. The lone “K” header row is Kelvin, not "
                "equilibrium K."
            ),
            "records": records,
        }
        if dH:
            out["delta_H_298"] = dH
        return out

    @staticmethod
    def _gas_fe_body_rows(rows: list[list[Any]]) -> list[list[Any]]:
        body: list[list[Any]] = []
        for row in rows:
            if not row:
                continue
            head = " ".join(str(c) for c in row if c is not None).casefold()
            if re.search(r"\bfef\b", head) and not re.match(r"^\s*\d", head):
                continue
            if re.match(r"^\s*t\b", head) and "fef" in head:
                continue
            if re.match(r"^\s*k\b", head) and "j" in head:
                continue
            first = SternJsonValues.cell(str(row[0])) if row[0] is not None else None
            if not isinstance(first, (int, float)):
                continue
            if first < 200 or first > 6000:
                continue
            body.append(row)
        return body

    @staticmethod
    def _gas_fe_record_from_cells(
        cells: list[Any],
        *,
        species: tuple[str, str, str],
    ) -> Optional[dict[str, Any]]:
        nums: list[float] = []
        for c in cells:
            v = SternJsonValues.cell(str(c) if c is not None else "")
            if isinstance(v, (int, float)):
                nums.append(float(v))
        if len(nums) < 6:
            return None
        T, a, b, c, dfef, dg = nums[:6]
        return {
            "T_K": T,
            f"{species[0]}_fef": a,
            f"{species[1]}_fef": b,
            f"{species[2]}_fef": c,
            "delta_fef": dfef,
            "delta_G_kJ": dg,
        }

    @staticmethod
    def parse_decomposition(
        blocks: list[dict[str, Any]],
        *,
        formula: Optional[str],
        reaction: Optional[str],
        K_equals: Optional[str],
        points: list[EquilibriumPoint],
    ) -> Optional[dict[str, Any]]:
        eq_block = next(
            (b for b in blocks if b.get("role") == "equilibrium_table"), None
        )
        rx = next((b.get("text") for b in blocks if b.get("role") == "reaction"), None)
        # Prefer reaction ΔH math (not ΔHf table)
        dH = None
        for b in blocks:
            if b.get("role") != "delta_H":
                continue
            if b.get("rows"):
                continue
            text = str(b.get("text") or "")
            if "298" in text or "kJ" in text.casefold():
                dH = text
                break
        records = SternStructuredTables._free_energy_records(
            eq_block.get("rows") if eq_block else None,
            points=points,
        )
        if not records and not rx and not dH:
            return None
        oxide = None
        salt = formula
        if reaction and "=" in reaction:
            # Na2CO3(s) = Na2O(s) + CO2(g)
            left = reaction.split("=")[0].strip()
            salt = re.sub(r"\(.*$", "", left).strip() or salt
            m = re.search(r"=\s*([A-Za-z0-9]+)\s*\(", reaction)
            if m:
                oxide = m.group(1)
        columns = [
            "T_K",
            "oxide_fef",
            "salt_fef",
            "delta_fef",
            "delta_G_kJ",
            "logK",
            "K",
        ]
        note = (
            "Stern free-energy table has these seven columns. "
            "For this reaction K equals the gas partial pressure "
            f"({K_equals or 'P_gas'}, atm); there is no separate P column in the source."
        )
        out: dict[str, Any] = {
            "title": f"Decomposition of {formula}" if formula else "Decomposition",
            "reaction": reaction or rx,
            "columns": columns,
            "column_units": {
                "oxide_fef": "J K-1 mol-1",
                "salt_fef": "J K-1 mol-1",
                "delta_fef": "J K-1 mol-1",
                "delta_G_kJ": "kJ mol-1",
                "K": "dimensionless; = P_gas / atm when K_equals is a pressure",
            },
            "oxide_species": oxide,
            "salt_species": salt,
            "K_equals": K_equals,
            "note": note,
            "records": records,
        }
        if dH:
            out["delta_H_298"] = dH
        return out

    @staticmethod
    def _free_energy_records(
        rows: Optional[list[list[Any]]],
        *,
        points: list[EquilibriumPoint],
    ) -> list[dict[str, Any]]:
        """Build 7-field records from OCR rows when possible; else from points.

        Prefer T / logK / K from ``points`` when present (already unit-row
        repaired). Fill oxide/salt fef columns from the HTML row grid.
        """
        records: list[dict[str, Any]] = []
        if rows:
            body = SternStructuredTables._fe_body_rows(rows)
            for cells in body:
                rec = SternStructuredTables._fe_record_from_cells(cells)
                if rec:
                    records.append(rec)
        if points and records and len(points) == len(records):
            merged: list[dict[str, Any]] = []
            for p, r in zip(points, records):
                merged.append(
                    {
                        "T_K": p.T_K,
                        "oxide_fef": r.get("oxide_fef"),
                        "salt_fef": r.get("salt_fef"),
                        "delta_fef": r.get("delta_fef"),
                        "delta_G_kJ": r.get("delta_G_kJ"),
                        "logK": p.logK if p.logK is not None else r.get("logK"),
                        "K": p.K if p.K is not None else r.get("K"),
                    }
                )
            return merged
        if records:
            return records
        # Fallback: logK/K only (text path) — still no invented P_atm field
        for p in points:
            records.append(
                {
                    "T_K": p.T_K,
                    "oxide_fef": None,
                    "salt_fef": None,
                    "delta_fef": None,
                    "delta_G_kJ": None,
                    "logK": p.logK,
                    "K": p.K,
                }
            )
        return records

    @staticmethod
    def _fe_body_rows(rows: list[list[Any]]) -> list[list[Any]]:
        out: list[list[Any]] = []
        for row in rows:
            if not row:
                continue
            head = " ".join(str(c) for c in row if c is not None).casefold()
            if "log" in head and "k" in head and not any(
                isinstance(c, (int, float)) and c > 200 for c in row[:1]
            ):
                continue
            if any(
                isinstance(c, str) and re.search(r"\b(J|kJ|deg|fef)\b", c, re.I)
                for c in row
            ) and not any(isinstance(c, (int, float)) for c in row[:1]):
                # unit row
                continue
            if str(row[0]).casefold() in {"t", "phase"}:
                continue
            out.append(row)
        return out

    @staticmethod
    def _fe_record_from_cells(cells: list[Any]) -> Optional[dict[str, Any]]:
        if len(cells) < 3:
            return None
        T = None
        try:
            T = float(cells[0])  # type: ignore[arg-type]
        except (TypeError, ValueError):
            return None
        if T < 200 or T > 2500:
            return None
        # Prefer last-two as logK, K when ≥7 cells (full Stern layout)
        vals = list(cells)
        while len(vals) < 7:
            vals.append(None)

        def num(x: Any) -> Optional[float]:
            if x is None or x == "":
                return None
            if isinstance(x, (int, float)):
                return float(x)
            v = SternJsonValues.cell(str(x))
            return float(v) if isinstance(v, (int, float)) else None

        if len(cells) >= 7:
            oxide, salt, dfef, dg, logK, K = (
                num(vals[1]),
                num(vals[2]),
                num(vals[3]),
                num(vals[4]),
                num(vals[5]),
                num(vals[6]),
            )
        else:
            # Narrow OCR: T, logK, K
            oxide = salt = dfef = dg = None
            logK = num(vals[-2]) if len(vals) >= 2 else None
            K = num(vals[-1])
            if logK is not None and (logK < -80 or logK > 5):
                logK = None
        if logK is None and K is None:
            return None
        if K is None and logK is not None:
            K = 10.0 ** logK
        if logK is None and K is not None and K > 0:
            import math

            logK = math.log10(K)
        return {
            "T_K": T,
            "oxide_fef": oxide,
            "salt_fef": salt,
            "delta_fef": dfef,
            "delta_G_kJ": dg,
            "logK": logK,
            "K": K,
        }

    @staticmethod
    def points_from_decomp_records(
        records: list[dict[str, Any]],
    ) -> list[EquilibriumPoint]:
        pts: list[EquilibriumPoint] = []
        for r in records:
            T = r.get("T_K")
            if T is None:
                continue
            pts.append(
                EquilibriumPoint(
                    T_K=float(T),
                    logK=r.get("logK"),
                    K=r.get("K"),
                    P_atm=None,  # not a Stern column for carbonate free-energy tables
                )
            )
        return pts

    @staticmethod
    def _split_density(
        raw: Any,
    ) -> tuple[Optional[float], Optional[str], Optional[str]]:
        """Return ``(d, d_unit, d_note)`` — e.g. ``4.308 (x-ray)`` → note only."""
        if raw is None or raw == "":
            return None, None, None
        if isinstance(raw, (int, float)):
            return float(raw), None, None
        s = SternJsonValues.detex(str(raw)).strip()
        m = re.match(
            r"^(?P<v>[+-]?\d+(?:\.\d+)?)\s*"
            r"(?:"
            r"(?P<u>g\s*(?:cm|ml|mL)(?:\s*-?\s*[13])?|gcm-3|gml-1)"
            r"|\((?P<note>[^)]+)\)"
            r")?\s*$",
            s,
            re.I,
        )
        if m:
            unit = m.group("u")
            note = m.group("note")
            if unit:
                u = unit.casefold().replace(" ", "")
                if "cm" in u:
                    unit = "g cm-3"
                elif "ml" in u:
                    unit = "g ml-1"
                else:
                    unit = SternJsonValues.detex(unit)
            if note:
                note = note.strip()
            return float(m.group("v")), unit, note
        v = SternJsonValues.cell(s)
        if isinstance(v, (int, float)):
            return float(v), None, None
        return None, None, None

    @staticmethod
    def _parse_T(raw: Any) -> tuple[Optional[float], Optional[float]]:
        if isinstance(raw, (int, float)):
            return float(raw), None
        if raw is None:
            return None, None
        s = SternJsonValues.detex(str(raw)).replace("±", "±")
        m = _T_UNC.match(s.replace("+/-", "±"))
        if not m:
            # "1129 2" from broken ± OCR
            parts = s.split()
            if len(parts) >= 2:
                try:
                    return float(parts[0]), float(parts[1])
                except ValueError:
                    pass
            v = SternJsonValues.cell(s)
            return (float(v), None) if isinstance(v, (int, float)) else (None, None)
        T = float(m.group("t"))
        unc = float(m.group("u")) if m.group("u") else None
        return T, unc

    @staticmethod
    def _phase_change(raw: Any) -> Optional[str]:
        if raw is None:
            return None
        s = SternJsonValues.detex(str(raw))
        s = _ARROW.sub("→", s)
        s = s.replace("\\leftarrow", "←").replace("\\rightarrow", "→")
        # OCR often reads liquid ``l`` as ``1`` and may drop the arrow glyph
        s = re.sub(r"→\s*1\b", "→ l", s)
        s = re.sub(r"\bc, I\s+1\b", "c, I → l", s)
        s = re.sub(r"\s+", " ", s).strip()
        # Ensure arrow present when OCR dropped it: "c, IV c, III"
        if "→" not in s and "←" not in s and re.search(r"\bc,", s):
            s = re.sub(r"\s+(c,)", r" → \1", s, count=1)
            s = re.sub(r"\s+(l)\b", r" → \1", s, count=1)
        return s or None

    @staticmethod
    def _species_value_records(rows: list[list[Any]]) -> list[dict[str, Any]]:
        recs: list[dict[str, Any]] = []
        for row in rows:
            if not row or len(row) < 2:
                continue
            species = row[0]
            if species is None or not re.match(
                r"^[A-Za-z]", str(species)
            ):
                continue
            if str(species).casefold() in {"references", "s", "delta hf"}:
                continue
            v1 = row[1] if len(row) > 1 else None
            v2 = row[2] if len(row) > 2 else None
            ref = row[3] if len(row) > 3 else None
            if not isinstance(v1, (int, float)):
                continue
            recs.append(
                {
                    "species": SternJsonValues.formula_token(str(species))
                    or str(species),
                    "SI": float(v1),
                    "cal": float(v2) if isinstance(v2, (int, float)) else v2,
                    "references": ref,
                }
            )
        return recs
