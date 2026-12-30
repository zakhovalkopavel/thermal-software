"""
pubchem.pubchem_decomposition_scan — Walk catalogue compounds and collect PubChem decomposition Td.

Uses ``PubchemSearcher`` (stored class files first, then live PUG). Successful responses are kept in
``processed-compounds.json``; failures are appended to ``failed.log``; every found Td is written at
once into ``decomposition-temperatures.json`` (+ CSV). Defaults live under ``PUBCHEM_DIR``
(``tmp/sources/physical-properties/pubchem/``) next to the class jsonl files.

Spec: docs/scripts/PUBCHEM_SPEC.md
"""
from __future__ import annotations

import csv
import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from pubchem.constants.pubchem import (
    PUBCHEM_BY_CAS,
    PUBCHEM_BY_FORMULA,
    PUBCHEM_BY_NAME,
    PUBCHEM_DECOMPOSITION_TEMPERATURES_CSV,
    PUBCHEM_DECOMPOSITION_TEMPERATURES_JSON,
    PUBCHEM_FAILED_LOG,
    PUBCHEM_OK,
    PUBCHEM_PROCESSED_COMPOUNDS_FILE,
)
from pubchem.decomposition_temperature import DecompositionTemperature
from pubchem.pubchem_blocked_error import PubchemBlockedError
from pubchem.pubchem_query import PubchemQuery
from pubchem.pubchem_record import PubchemRecord
from pubchem.pubchem_searcher import PubchemSearcher

logger = logging.getLogger(__name__)

PROCESSED_FILE = PUBCHEM_PROCESSED_COMPOUNDS_FILE
DATASET_JSON = PUBCHEM_DECOMPOSITION_TEMPERATURES_JSON
DATASET_CSV = PUBCHEM_DECOMPOSITION_TEMPERATURES_CSV
FAILED_LOG = PUBCHEM_FAILED_LOG


@dataclass(frozen=True)
class CatalogueCompound:
    """One row of ``compound-data/index.json`` ``compounds``."""

    compound_id: str
    cas: Optional[str]
    name: str
    formula: str
    compound_class: str


class PubchemDecompositionScan:
    """Resumable PubChem decomposition scan over the compound-data index."""

    def __init__(
        self,
        searcher: PubchemSearcher,
        report_dir: Path,
        *,
        refresh: bool = False,
        offline_only: bool = False,
        retry_failed: bool = False,
    ) -> None:
        self.searcher = searcher
        self.report_dir = report_dir
        self.refresh = refresh
        self.offline_only = offline_only
        self.retry_failed = retry_failed
        self.report_dir.mkdir(parents=True, exist_ok=True)
        self.processed_path = report_dir / PROCESSED_FILE
        self.dataset_path = report_dir / DATASET_JSON
        self.dataset_csv_path = report_dir / DATASET_CSV
        self.failed_path = report_dir / FAILED_LOG
        self.processed = self._load_processed()
        self.dataset = self._load_dataset()

    @staticmethod
    def read_catalogue(index_path: Path) -> list[CatalogueCompound]:
        """All catalogue compounds from ``index.json``, sorted by compoundId."""
        index = json.loads(index_path.read_text(encoding="utf-8"))
        rows: list[CatalogueCompound] = []
        for compound_id, meta in (index.get("compounds") or {}).items():
            if not isinstance(meta, dict):
                continue
            rows.append(
                CatalogueCompound(
                    compound_id=str(meta.get("compoundId") or compound_id),
                    cas=(str(meta["cas"]) if meta.get("cas") else None),
                    name=str(meta.get("name") or compound_id),
                    formula=str(meta.get("displayFormula") or meta.get("hill") or ""),
                    compound_class=str(meta.get("class") or "unclassified"),
                ),
            )
        rows.sort(key=lambda row: row.compound_id)
        return rows

    def failed_compound_ids(self) -> set[str]:
        """Unique compoundIds from ``failed.log`` plus processed rows whose status is not ``ok``."""
        ids: set[str] = set()
        if self.failed_path.is_file():
            for line in self.failed_path.read_text(encoding="utf-8").splitlines():
                parts = line.split("\t")
                if len(parts) >= 2 and parts[1].strip():
                    ids.add(parts[1].strip())
        for compound_id, meta in self.processed["compounds"].items():
            if meta.get("status") != PUBCHEM_OK:
                ids.add(compound_id)
        return ids

    def run(self, compounds: list[CatalogueCompound], *, limit: Optional[int] = None) -> int:
        """
        Scan ``compounds`` (optionally truncated by ``limit``).

        Returns a process exit code: 0 done, 1 failures present, 2 PubChem blocked, 130 interrupted.
        """
        if self.retry_failed:
            failed_ids = self.failed_compound_ids()
            todo = [row for row in compounds if row.compound_id in failed_ids]
            # Force a live re-ask for stored notFound / ambiguous / charged answers.
            self.refresh = True
            logger.info("[pubchem-decomp] Retrying %d failed compound(s)", len(todo))
        else:
            todo = [
                row for row in compounds
                if self.refresh or row.compound_id not in self.processed["compounds"]
            ]
        if limit is not None:
            todo = todo[:limit]
        if not todo:
            logger.info("[pubchem-decomp] Nothing to scan")
            return 0
        code = 0
        try:
            for index, row in enumerate(todo, start=1):
                if index == 1 or index % 50 == 0 or index == len(todo):
                    logger.info(
                        "[pubchem-decomp] %d / %d (processed=%d, with Td=%d)",
                        index, len(todo), len(self.processed["compounds"]), len(self.dataset["entries"]),
                    )
                try:
                    self._scan_one(row)
                except PubchemBlockedError:
                    raise
                except Exception as exc:  # noqa: BLE001 — keep scanning; log and continue
                    code = 1
                    self._log_failure(row, f"error: {exc}")
        except KeyboardInterrupt:
            logger.warning("[pubchem-decomp] Interrupted — reports flushed")
            self._flush_all()
            return 130
        except PubchemBlockedError as exc:
            logger.error("[pubchem-decomp] Stopped, PubChem refuses requests: %s", exc)
            self._flush_all()
            return 2
        self._flush_all()
        if self.searcher.requested:
            self.searcher.compact()
        logger.info(
            "[pubchem-decomp] Done — processed=%d with Td=%d → %s",
            len(self.processed["compounds"]),
            len(self.dataset["entries"]),
            self.report_dir,
        )
        return code

    def _scan_one(self, row: CatalogueCompound) -> None:
        query_text, by = self._query_for(row)
        if query_text is None:
            self._log_failure(row, "no CAS, formula or name to query")
            return
        try:
            query = PubchemQuery.parse(query_text, by)
        except ValueError as exc:
            self._log_failure(row, f"bad query {query_text!r}: {exc}")
            return

        if self.offline_only:
            record = self.searcher.stored(query.key)
            if record is None:
                self._log_failure(row, f"offline: no stored PubChem record for {query.key}")
                return
        else:
            record = self.searcher.fetch(query, compound_class=row.compound_class, refresh=self.refresh)
            if record is None:
                self._log_failure(row, f"PubChem refused the request for {query.key}")
                return

        if record.result.status != PUBCHEM_OK:
            self._log_failure(row, f"status={record.result.status} query={query.key}")
            # Still keep a processed stub so resume skips unless --refresh.
            self._store_processed(row, record, query.key, by, None, [], [])
            return

        primary, temperatures, texts = DecompositionTemperature.from_record(record)
        self._store_processed(row, record, query.key, by, primary, temperatures, texts)
        if primary is not None:
            self._store_dataset_entry(row, primary, temperatures, texts)
            logger.info(
                "[pubchem-decomp] Td %s K — %s (%s)",
                primary, row.compound_id, row.cas or row.formula,
            )

    def _store_processed(
        self,
        row: CatalogueCompound,
        record: PubchemRecord,
        query_text: str,
        by: str,
        primary: Optional[float],
        temperatures: list[float],
        texts: list[str],
    ) -> None:
        self.processed["compounds"][row.compound_id] = {
            "compoundId": row.compound_id,
            "cas": row.cas,
            "name": row.name,
            "formula": row.formula,
            "class": row.compound_class,
            "query": query_text,
            "queryBy": by,
            "status": record.result.status,
            "cid": record.result.cid,
            "pubchemCas": record.result.cas,
            "pubchemName": record.result.name,
            "pubchemFormula": record.result.formula,
            "decompositionTexts": texts,
            "decompositionTemperature_K": primary,
            "decompositionTemperatures_K": temperatures,
            "retrievedAt": datetime.now(timezone.utc).isoformat(),
        }
        self.processed["generatedAt"] = datetime.now(timezone.utc).isoformat()
        self.processed["count"] = len(self.processed["compounds"])
        self._atomic_write_json(self.processed_path, self.processed)

    def _store_dataset_entry(
        self,
        row: CatalogueCompound,
        primary: float,
        temperatures: list[float],
        texts: list[str],
    ) -> None:
        entry = {
            "compoundId": row.compound_id,
            "cas": row.cas,
            "name": row.name,
            "formula": row.formula,
            "decompositionTemperature_K": primary,
            "decompositionTemperatures_K": temperatures,
            "texts": texts,
        }
        by_id = {item["compoundId"]: item for item in self.dataset["entries"]}
        by_id[row.compound_id] = entry
        self.dataset["entries"] = sorted(by_id.values(), key=lambda item: item["compoundId"])
        self.dataset["count"] = len(self.dataset["entries"])
        self.dataset["generatedAt"] = datetime.now(timezone.utc).isoformat()
        self._atomic_write_json(self.dataset_path, self.dataset)
        self._write_dataset_csv()

    def _write_dataset_csv(self) -> None:
        with self.dataset_csv_path.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(
                handle,
                fieldnames=[
                    "compoundId", "cas", "name", "formula", "decompositionTemperature_K",
                ],
            )
            writer.writeheader()
            for item in self.dataset["entries"]:
                writer.writerow({
                    "compoundId": item["compoundId"],
                    "cas": item.get("cas") or "",
                    "name": item.get("name") or "",
                    "formula": item.get("formula") or "",
                    "decompositionTemperature_K": item["decompositionTemperature_K"],
                })

    def _log_failure(self, row: CatalogueCompound, message: str) -> None:
        line = (
            f"{datetime.now(timezone.utc).isoformat()}\t{row.compound_id}\t"
            f"{row.cas or ''}\t{row.formula}\t{message}\n"
        )
        with self.failed_path.open("a", encoding="utf-8") as handle:
            handle.write(line)
        logger.warning("[pubchem-decomp] FAIL %s — %s", row.compound_id, message)

    def _flush_all(self) -> None:
        self.processed["generatedAt"] = datetime.now(timezone.utc).isoformat()
        self.processed["count"] = len(self.processed["compounds"])
        self._atomic_write_json(self.processed_path, self.processed)
        self.dataset["generatedAt"] = datetime.now(timezone.utc).isoformat()
        self.dataset["count"] = len(self.dataset["entries"])
        self._atomic_write_json(self.dataset_path, self.dataset)
        self._write_dataset_csv()

    def _load_processed(self) -> dict[str, Any]:
        if self.processed_path.is_file():
            data = json.loads(self.processed_path.read_text(encoding="utf-8"))
            data.setdefault("compounds", {})
            return data
        return {"generatedAt": None, "count": 0, "compounds": {}}

    def _load_dataset(self) -> dict[str, Any]:
        if self.dataset_path.is_file():
            data = json.loads(self.dataset_path.read_text(encoding="utf-8"))
            data.setdefault("entries", [])
            data.setdefault("unit", "K")
            return data
        return {"generatedAt": None, "unit": "K", "count": 0, "entries": []}

    @staticmethod
    def _atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        tmp.replace(path)

    @staticmethod
    def _query_for(row: CatalogueCompound) -> tuple[Optional[str], str]:
        if row.cas:
            return row.cas, PUBCHEM_BY_CAS
        if row.formula:
            return row.formula, PUBCHEM_BY_FORMULA
        if row.name:
            return row.name, PUBCHEM_BY_NAME
        return None, PUBCHEM_BY_NAME
