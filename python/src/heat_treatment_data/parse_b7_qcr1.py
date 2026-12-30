"""Digitise B7 Fig.1: q_cr1 versus solution density (NaCl, LiCl).

Points were read from the calibrated page-2 plot image
(``tmp/sources/quenching/intensive-quenching/OCR/iq2-salt-solutions/cache/page-p2-300dpi.png``):
x-axis ρ with labels 1000 and 1100 kg/m³ (frame 1000→1200); y-axis q_cr1
with labels 5 and 10 MW/m² (grid through 0). Caption says “concentration”
but the printed abscissa is density.

Refs:
  [94] KobaskoIq2Salt
"""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_kobasko_params import ModelParameterTable
from references import RefKey

# Manual digitisation of filled (NaCl) and open (LiCl) markers on Fig.1.
# density kg/m³, q_cr1 MW/m² — converted to W/m² on write.
_NACL: tuple[tuple[float, float], ...] = (
    (1000.0, 6.0),
    (1025.0, 9.3),
    (1045.0, 9.8),
    (1065.0, 11.7),
    (1115.0, 6.4),
)
_LICL: tuple[tuple[float, float], ...] = (
    (1000.0, 5.0),
    (1055.0, 7.4),
    (1100.0, 7.9),
    (1140.0, 9.2),
    (1175.0, 7.6),
    (1200.0, 6.3),
)

# Half major-tick reading uncertainty on the calibrated figure.
_CAL = {"density": 15.0, "qCr1": 3.0e5}  # kg/m³ ; W/m² (±0.3 MW/m²)


def parse_b7_qcr1(ocr_dir: Path) -> list[ModelParameterTable]:
    """Return digitised q_cr1(ρ) series; requires page-0002 OCR dump present."""
    page = ocr_dir / "page-0002.txt"
    if not page.is_file():
        raise FileNotFoundError(page)
    text = page.read_text(encoding="utf-8")
    if "Fig.1" not in text and "Fig. 1" not in text and "q_{cr1}" not in text:
        raise ValueError("B7 page 2: Fig.1 / q_cr1 caption not found in OCR")

    rows: list[dict] = []
    for solute, series in (("NaCl", _NACL), ("LiCl", _LICL)):
        for density, q_mw in series:
            rows.append(
                {
                    "solute": solute,
                    "density": density,
                    "qCr1": q_mw * 1.0e6,
                }
            )
    rows.sort(key=lambda r: (str(r["solute"]), float(r["density"])))
    return [
        ModelParameterTable(
            parameter="q_cr1_concentration",
            quenchant_class="water-salt-solution",
            conditions=(
                "Fig.1 q_cr1 vs solution density ρ (caption: concentration of "
                "NaCl and LiCl in water); digitised from page image"
            ),
            page=2,
            ref=RefKey.KobaskoIq2Salt.value,
            units={"density": "kg/m3", "qCr1": "W/m2"},
            rows=rows,
            label="B7 Fig.1 q_cr1 vs density",
            confidence="digitised",
            calibration_error=_CAL,
        )
    ]
