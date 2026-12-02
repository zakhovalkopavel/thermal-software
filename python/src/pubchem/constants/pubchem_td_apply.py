"""
pubchem.constants.pubchem_td_apply — Offline apply of scanned PubChem Td into compound-data.

Experimental ``decompositionTemperature`` values written from
``decomposition-temperatures.json`` use a stable string ``ref`` (not a RefKey),
matching other PubChem experimental rows such as ``pubchem1302``.
"""
from __future__ import annotations

from pubchem.constants.pubchem import (
    PUBCHEM_DECOMPOSITION_TEMPERATURES_JSON,
    PUBCHEM_DIR,
)

# Catalogue property key (Algorithm 1 — hard Tmax cap).
PUBCHEM_TD_PROPERTY = "decompositionTemperature"

# Stable provenance tag for scan-sourced rows (distinct from ``pubchemNNNN`` line cites).
PUBCHEM_TD_REF = "pubchemDecomposition"

# Join PubChem narrative strings on the primary value's ``citation``.
PUBCHEM_TD_CITATION_SEP = " | "

DEFAULT_PUBCHEM_TD_DATASET = f"{PUBCHEM_DIR}/{PUBCHEM_DECOMPOSITION_TEMPERATURES_JSON}"
DEFAULT_COMPOUND_INDEX = "shared/processed/compound-data/index.json"
DEFAULT_COMPOUND_ROOT = "shared/processed/compound-data"
DEFAULT_APPLY_REPORT_DIR = "reports/compound-data"
