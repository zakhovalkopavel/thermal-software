"""Parse Brito 2018 vegetable-oil quench logger workbooks into cooling curves.

The 1 Hz series are the measured logger numbers. Probe geometry, austenitising
temperatures, bath temperatures and unagitated immersion come from the 2019 paper.

Refs:
  [181] BritoRamosResende2018
  [182] BritoRamosResende2019
"""

from __future__ import annotations

import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

from heat_treatment_data.paths import processed_dir, repo_root
from heat_treatment_data.writers import (
    clear_kind_dir,
    replace_kind_entries,
    write_record,
)
from references import RefKey

_SSML = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
_REL_NS = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
_CELL_REF = re.compile(r"([A-Z]+)(\d+)")
_SHEET = re.compile(r"^(Sunflower|Soy|Mineral)(1045|4340)_(25|40|60|80)C$")
_TEMPO_HEADER = re.compile(r"^tempo\s*\(s\)$", re.IGNORECASE)
_T_HEADERS = frozenset({"t ent principal", "t principal said"})

_WORKBOOK_NAME = (
    "Cooling curve data obtained from quenching in vegetable oils "
    "(Brito, Ramos, Resende 2018).xlsx"
)
_OILS = {
    "Sunflower": "sunflower-oil",
    "Soy": "soybean-oil",
    "Mineral": "mineral-oil",
}
_STEELS = {
    "1045": "AISI 1045",
    "4340": "AISI 4340",
}
_INITIAL_C = {"1045": 850.0, "4340": 870.0}
_CELSIUS_OFFSET_K = 273.15
_LOGGER_C_DECIMALS = 1
_KELVIN_DECIMALS = 2
_PROBE_DIAMETER_M = 0.013
_PROBE_LENGTH_M = 0.060
_AGITATION = "none"
_EXPECTED_SHEETS = 24
_FORMAT = {"id": "quench-cooling-curve", "version": 1}


class BritoCoolingCurves:
    """Workbook → ``quench-cooling-curve`` records in SI units."""

    @staticmethod
    def workbook_path(root: Path | None = None) -> Path:
        base = root or repo_root()
        return (
            base
            / "tmp"
            / "sources"
            / "quenching"
            / "oils-and-process"
            / _WORKBOOK_NAME
        )

    @staticmethod
    def parse(path: Path) -> list[dict[str, Any]]:
        sheets = BritoCoolingCurves._load_sheets(path)
        records: list[dict[str, Any]] = []
        for name, rows in sheets:
            match = _SHEET.match(name)
            if match is None:
                raise ValueError(f"unexpected Brito sheet name: {name}")
            records.append(BritoCoolingCurves._record(name, match, rows))
        if len(records) != _EXPECTED_SHEETS:
            raise ValueError(
                f"expected {_EXPECTED_SHEETS} Brito sheets, got {len(records)}"
            )
        records.sort(key=lambda rec: rec["id"])
        return records

    @staticmethod
    def promote(
        root: Path,
        processed: Path | None,
        index: dict[str, Any],
        summary: dict[str, Any],
    ) -> None:
        """Write cooling-curve files when the workbook is present."""
        out = processed or processed_dir(root)
        workbook = BritoCoolingCurves.workbook_path(root)
        if not workbook.is_file():
            summary["warnings"].append(
                "Brito 2018 cooling-curve workbook not present; "
                "cooling-curves left unchanged"
            )
            return
        clear_kind_dir(out, "quench-cooling-curve")
        entries: dict[str, dict] = {}
        docs = BritoCoolingCurves.parse(workbook)
        for doc in docs:
            meta = write_record(
                out,
                "quench-cooling-curve",
                doc,
                label=(
                    f"{doc['quenchant']} {doc['probe']['material']} "
                    f"{doc['bathTemperature']} K ({len(doc['series'])} pts)"
                ),
            )
            entries[doc["id"]] = meta
        replace_kind_entries(index, "quench-cooling-curve", entries)
        summary["counts"]["quench-cooling-curve"] = len(entries)
        summary["counts"]["quench-cooling-curve-points"] = sum(
            len(doc["series"]) for doc in docs
        )

    @staticmethod
    def _record(
        sheet_name: str,
        match: re.Match[str],
        rows: dict[int, dict[str, str | None]],
    ) -> dict[str, Any]:
        oil_token, steel_token, bath_token = match.groups()
        oil = _OILS[oil_token]
        steel = _STEELS[steel_token]
        bath_c = float(bath_token)
        series = BritoCoolingCurves._series(sheet_name, rows)
        record_id = (
            f"brito-{oil}-{steel_token}-{int(bath_c)}c"
        )
        return {
            "format": dict(_FORMAT),
            "id": record_id,
            "quenchant": oil,
            "bathTemperature": round(bath_c + _CELSIUS_OFFSET_K, _KELVIN_DECIMALS),
            "agitation": _AGITATION,
            "probe": {
                "material": steel,
                "diameter": _PROBE_DIAMETER_M,
                "length": _PROBE_LENGTH_M,
            },
            "initialTemperature": round(
                _INITIAL_C[steel_token] + _CELSIUS_OFFSET_K,
                _KELVIN_DECIMALS,
            ),
            "series": series,
            "confidence": "measured",
            "ref": RefKey.BritoRamosResende2018.value,
        }

    @staticmethod
    def _series(
        sheet_name: str,
        rows: dict[int, dict[str, str | None]],
    ) -> list[dict[str, float | int]]:
        header = rows.get(1)
        if not header:
            raise ValueError(f"{sheet_name}: missing header row")
        t_col, temp_col = BritoCoolingCurves._columns(sheet_name, header)
        series: list[dict[str, float | int]] = []
        for row_idx in sorted(k for k in rows if k > 1):
            row = rows[row_idx]
            t_raw = row.get(t_col)
            temp_raw = row.get(temp_col)
            if t_raw is None and temp_raw is None:
                continue
            if t_raw is None or temp_raw is None:
                raise ValueError(f"{sheet_name} row {row_idx}: incomplete sample")
            t_s = BritoCoolingCurves._time_s(t_raw)
            t_k = BritoCoolingCurves._kelvin(temp_raw)
            series.append({"t": t_s, "T": t_k})
        if not series:
            raise ValueError(f"{sheet_name}: empty cooling curve")
        return series

    @staticmethod
    def _columns(
        sheet_name: str,
        header: dict[str, str | None],
    ) -> tuple[str, str]:
        t_col = ""
        temp_col = ""
        for col, value in header.items():
            if value is None:
                continue
            label = " ".join(str(value).split()).lower()
            if _TEMPO_HEADER.match(label):
                t_col = col
            elif label in _T_HEADERS:
                temp_col = col
        if not t_col or not temp_col:
            raise ValueError(f"{sheet_name}: Tempo / temperature columns not found")
        return t_col, temp_col

    @staticmethod
    def _time_s(raw: str) -> int | float:
        value = float(raw)
        rounded = round(value)
        if abs(value - rounded) < 1e-9:
            return int(rounded)
        return value

    @staticmethod
    def _kelvin(raw: str) -> float:
        celsius = round(float(raw), _LOGGER_C_DECIMALS)
        return round(celsius + _CELSIUS_OFFSET_K, _KELVIN_DECIMALS)

    @staticmethod
    def _load_sheets(
        path: Path,
    ) -> list[tuple[str, dict[int, dict[str, str | None]]]]:
        with zipfile.ZipFile(path) as book:
            shared = BritoCoolingCurves._shared_strings(book)
            targets = BritoCoolingCurves._sheet_targets(book)
            out: list[tuple[str, dict[int, dict[str, str | None]]]] = []
            for name, target in targets:
                xml = ET.fromstring(book.read(target))
                out.append((name, BritoCoolingCurves._sheet_rows(xml, shared)))
            return out

    @staticmethod
    def _shared_strings(book: zipfile.ZipFile) -> list[str]:
        if "xl/sharedStrings.xml" not in book.namelist():
            return []
        root = ET.fromstring(book.read("xl/sharedStrings.xml"))
        strings: list[str] = []
        for item in root.findall("m:si", _SSML):
            strings.append(
                "".join((node.text or "") for node in item.findall(".//m:t", _SSML))
            )
        return strings

    @staticmethod
    def _sheet_targets(book: zipfile.ZipFile) -> list[tuple[str, str]]:
        workbook = ET.fromstring(book.read("xl/workbook.xml"))
        rels = ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {
            rel.attrib["Id"]: rel.attrib["Target"] for rel in rels
        }
        sheets = workbook.find("m:sheets", _SSML)
        if sheets is None:
            raise ValueError("workbook has no sheets")
        out: list[tuple[str, str]] = []
        for sheet in sheets:
            name = sheet.attrib["name"]
            rid = sheet.attrib[f"{_REL_NS}id"]
            target = rid_to_target[rid]
            if not target.startswith("xl/"):
                target = "xl/" + target.lstrip("/")
            out.append((name, target))
        return out

    @staticmethod
    def _sheet_rows(
        xml: ET.Element,
        shared: list[str],
    ) -> dict[int, dict[str, str | None]]:
        rows: dict[int, dict[str, str | None]] = {}
        for cell in xml.findall(".//m:c", _SSML):
            ref = cell.attrib.get("r")
            if not ref:
                continue
            match = _CELL_REF.match(ref)
            if match is None:
                continue
            col, row_s = match.groups()
            rows.setdefault(int(row_s), {})[col] = BritoCoolingCurves._cell_value(
                cell, shared
            )
        return rows

    @staticmethod
    def _cell_value(cell: ET.Element, shared: list[str]) -> str | None:
        kind = cell.attrib.get("t")
        value = cell.find("m:v", _SSML)
        inline = cell.find("m:is", _SSML)
        if kind == "s" and value is not None and value.text is not None:
            return shared[int(value.text)]
        if kind == "inlineStr" and inline is not None:
            return "".join(
                (node.text or "") for node in inline.findall(".//m:t", _SSML)
            )
        if value is not None:
            return value.text
        return None
