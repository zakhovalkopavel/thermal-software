"""Aqueous salt–water binaries — separate SE source from mineral melting diagrams."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from aqueous_phase_diagrams.aqueous_draft_lister import AqueousDraftLister
from phase_diagrams.adapter import PhaseDiagramsAdapter
from source_extract.adapters.adapter_capabilities import AdapterCapabilities
from source_extract.adapters.source_kind import SourceKind

_DEFAULT_DATASET = "/app/shared/processed/aqueous-phase-diagrams"
_DEFAULT_WORK = "/app/reports/heat-treatment/aqueous-diagrams"


class AqueousPhaseDiagramsAdapter(PhaseDiagramsAdapter):
    """Same binary CLI as melts; roots point at the aqueous dataset / work dirs."""

    def __init__(self) -> None:
        super().__init__(
            dataset_root=Path(os.environ.get("SE_AQUEOUS_DATASET_ROOT", _DEFAULT_DATASET)),
            work_root=Path(os.environ.get("SE_AQUEOUS_WORK_ROOT", _DEFAULT_WORK)),
            history_root=Path(
                os.environ.get(
                    "SE_AQUEOUS_HISTORY_ROOT",
                    f"{os.environ.get('SE_AQUEOUS_WORK_ROOT', _DEFAULT_WORK)}/history",
                )
            ),
        )

    @property
    def adapter_id(self) -> str:
        return "aqueous-phase-diagrams"

    @property
    def display_name(self) -> str:
        return "Water–salt solutions (freezing + boiling)"

    @property
    def capabilities(self) -> AdapterCapabilities:
        return AdapterCapabilities(
            kinds=(SourceKind.DIAGRAMS,),
            commands=(
                "extract",
                "extract-batch",
                "calibrate",
                "validate",
                "promote",
                "compare",
                "tile",
            ),
            has_nbs_cross_check=False,
            has_compound_catalog=True,
            format_ids=("phase-diagram-system",),
        )

    def list_systems(self, source_id: str | None = None) -> list[dict[str, Any]]:
        return AqueousDraftLister(work_root=self._work, dataset_root=self._dataset).list_systems()

    def resolve_system(self, system_id: str, preferred: str | None = None) -> dict[str, Any]:
        return AqueousDraftLister(work_root=self._work, dataset_root=self._dataset).resolve(
            system_id,
            preferred=preferred,
        )


def get_adapter() -> AqueousPhaseDiagramsAdapter:
    return AqueousPhaseDiagramsAdapter()
