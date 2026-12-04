"""
pubchem.pubchem_td_writer — Write PubChem experimental Td + texts into compound-data.

Algorithm 1 (experimental): ``properties.decompositionTemperature`` hard-caps phase
windows. Narrative PubChem strings go on the primary value's ``citation``.

Merge policy: replace prior scan-sourced PubChem Td rows (``ref`` =
``pubchemDecomposition`` or legacy ``pubchem`` / ``pubchemNNNN`` only when the
value was written by this applicator — identified by ``PUBCHEM_TD_REF``); keep
any non-PubChem handbook Td rows.

Also updates ``index.json`` property/ref lists for written compounds.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Optional

from pubchem.constants.pubchem_td_apply import (
    PUBCHEM_TD_CITATION_SEP,
    PUBCHEM_TD_PROPERTY,
    PUBCHEM_TD_REF,
)
from pubchem.pubchem_td_dataset import PubchemTdDataset, PubchemTdEntry


@dataclass
class PubchemTdWriteReport:
    scanned: int = 0
    written: int = 0
    cleared: int = 0
    skipped_missing_compound: int = 0
    skipped_unchanged: int = 0
    errors: list[str] = field(default_factory=list)


class PubchemTdWriter:
    """Offline applicator: PubChem Td dataset → compound-data JSON + index."""

    def __init__(
        self,
        *,
        dataset: PubchemTdDataset,
        index_path: Path,
        compound_root: Path,
        clear_compound_ids: Optional[set[str]] = None,
    ) -> None:
        self.dataset = dataset
        self.index_path = index_path
        self.compound_root = compound_root
        self.clear_compound_ids = clear_compound_ids or set()

    def run(self, *, dry_run: bool = False) -> PubchemTdWriteReport:
        report = PubchemTdWriteReport()
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        compounds: dict[str, Any] = index.setdefault("compounds", {})
        index_dirty = False

        for entry in self.dataset.entries:
            report.scanned += 1
            meta = compounds.get(entry.compound_id)
            if meta is None:
                report.skipped_missing_compound += 1
                continue
            try:
                wrote, changed = self._apply_one(entry, meta, dry_run=dry_run)
            except Exception as exc:  # noqa: BLE001 — collect and continue
                report.errors.append(f"{entry.compound_id}\t{exc}")
                continue
            if not wrote:
                report.skipped_missing_compound += 1
                continue
            if not changed:
                report.skipped_unchanged += 1
                continue
            report.written += 1
            if self._touch_index_meta(meta):
                index_dirty = True

        for compound_id in sorted(self.clear_compound_ids):
            meta = compounds.get(compound_id)
            if meta is None:
                report.skipped_missing_compound += 1
                continue
            try:
                cleared, index_touched = self._clear_one(meta, dry_run=dry_run)
            except Exception as exc:  # noqa: BLE001 — collect and continue
                report.errors.append(f"{compound_id}\t{exc}")
                continue
            if cleared:
                report.cleared += 1
            if index_touched:
                index_dirty = True

        if index_dirty and not dry_run:
            self.index_path.write_text(
                json.dumps(index, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        return report

    def _apply_one(
        self,
        entry: PubchemTdEntry,
        meta: dict[str, Any],
        *,
        dry_run: bool,
    ) -> tuple[bool, bool]:
        rel = meta.get("file")
        entry_key = meta.get("entry")
        if not rel or entry_key is None:
            return False, False
        path = self.compound_root / rel
        if not path.is_file():
            return False, False
        doc = json.loads(path.read_text(encoding="utf-8"))
        entries = doc.get("entries") or {}
        record = entries.get(entry_key)
        if record is None:
            return False, False

        props = record.setdefault("properties", {})
        existing = list(props.get(PUBCHEM_TD_PROPERTY) or [])
        kept = [row for row in existing if not PubchemTdWriter._is_pubchem_td_ref(row.get("ref"))]
        pubchem_rows = PubchemTdWriter._build_values(entry)
        merged = [*kept, *pubchem_rows]
        if PubchemTdWriter._same_values(existing, merged):
            return True, False

        props[PUBCHEM_TD_PROPERTY] = merged
        if not dry_run:
            path.write_text(
                json.dumps(doc, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        return True, True

    def _clear_one(self, meta: dict[str, Any], *, dry_run: bool) -> tuple[bool, bool]:
        """Remove pubchemDecomposition rows; drop the property when only those remain."""
        rel = meta.get("file")
        entry_key = meta.get("entry")
        if not rel or entry_key is None:
            return False, False
        path = self.compound_root / rel
        if not path.is_file():
            return False, False
        doc = json.loads(path.read_text(encoding="utf-8"))
        entries = doc.get("entries") or {}
        record = entries.get(entry_key)
        if record is None:
            return False, False

        props = record.get("properties") or {}
        existing = list(props.get(PUBCHEM_TD_PROPERTY) or [])
        if not existing:
            return False, False
        kept = [row for row in existing if not PubchemTdWriter._is_pubchem_td_ref(row.get("ref"))]
        if len(kept) == len(existing):
            return False, False

        index_touched = False
        if kept:
            props[PUBCHEM_TD_PROPERTY] = kept
        else:
            props.pop(PUBCHEM_TD_PROPERTY, None)
            props_list = meta.get("properties") or []
            if PUBCHEM_TD_PROPERTY in props_list:
                meta["properties"] = [p for p in props_list if p != PUBCHEM_TD_PROPERTY]
                index_touched = True
        record["properties"] = props
        if not dry_run:
            path.write_text(
                json.dumps(doc, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
        return True, index_touched

    @staticmethod
    def _build_values(entry: PubchemTdEntry) -> list[dict[str, Any]]:
        citation = PUBCHEM_TD_CITATION_SEP.join(entry.texts) if entry.texts else None
        rows: list[dict[str, Any]] = []
        for index, T_K in enumerate(entry.temperatures_K):
            row: dict[str, Any] = {"value": T_K, "ref": PUBCHEM_TD_REF}
            if index == 0 and citation:
                row["citation"] = citation
            rows.append(row)
        return rows

    @staticmethod
    def _is_pubchem_td_ref(ref: Any) -> bool:
        if ref == PUBCHEM_TD_REF:
            return True
        if isinstance(ref, str) and ref == "pubchem":
            return True
        return False

    @staticmethod
    def _same_values(left: list[Any], right: list[Any]) -> bool:
        return json.dumps(left, sort_keys=True) == json.dumps(right, sort_keys=True)

    @staticmethod
    def _touch_index_meta(meta: dict[str, Any]) -> bool:
        dirty = False
        props = meta.setdefault("properties", [])
        if PUBCHEM_TD_PROPERTY not in props:
            props.append(PUBCHEM_TD_PROPERTY)
            props.sort()
            dirty = True
        refs = meta.setdefault("refs", [])
        if PUBCHEM_TD_REF not in refs and "pubchem" not in refs:
            refs.append(PUBCHEM_TD_REF)
            refs.sort()
            dirty = True
        return dirty
