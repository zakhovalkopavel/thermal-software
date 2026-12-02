"""
Surya OCR HTML-block parser (NSRDS-30 full-width table + two-column band).

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

import json
from pathlib import Path

from stern_nsrds.equilibrium_interpolate import EquilibriumInterpolate
from stern_nsrds.parse_ocr_blocks import OcrBlockParser


_CALCITE_TABLE = (
    "<table><tr><th rowspan=\"2\"><i>T</i></th><th>CaO</th><th>CaCO<sub>3</sub></th>"
    "<th colspan=\"4\">Reaction</th></tr>"
    "<tr><th>fef</th><th>fef</th><th>Δfef</th><th>ΔG</th><th>log <i>K</i></th>"
    "<th><i>K</i></th></tr>"
    "<tr><td>298.15</td><td><i>J deg<sup>-1</sup></i></td><td><i>J deg<sup>-1</sup></i>"
    "</td><td><i>J deg<sup>-1</sup></i></td><td><i>kJ</i></td><td></td><td></td></tr>"
    "<tr><td>400</td><td>-39.7</td><td>-92.9</td><td>-160.5</td><td>130.4</td><td>-22.850</td>"
    "<td>1.41 × 10^{-23}</td></tr>"
    "<tr><td>500</td><td>-41.5</td><td>-96.4</td><td>-160.3</td><td>114.2</td><td>-14.909</td>"
    "<td>1.23 × 10^{-15}</td></tr>"
    "<tr><td>900</td><td>-56.6</td><td>-128.2</td><td>-157.2</td><td>52.54</td><td>-3.430</td>"
    "<td>3.71 × 10^{-4}</td></tr>"
    "<tr><td>1000</td><td>-60.3</td><td>-136.4</td><td>-156.3</td><td>37.63</td><td>-2.184</td>"
    "<td>6.55 × 10^{-3}</td></tr>"
    "<tr><td>1200</td><td>-67.2</td><td>-151.8</td><td>-154.5</td><td>8.360</td><td>-0.397</td>"
    "<td>4.01 × 10^{-1}</td></tr>"
    "<tr><td></td><td>-70.5</td><td>-159.0</td><td>-153.6</td><td>-6.063</td><td>+0.264</td>"
    "<td>1.84</td></tr></table>"
)


def test_html_table_calcite_logk_and_layout(tmp_path: Path) -> None:
    """Full-width calcite table stays with Decomposition; Cesium/Cobalt split."""
    ocr = {
        "blocks": [
            {"html": "<p><i>Decomposition of CaCO<sub>2</sub></i></p>", "skipped": False},
            {
                "html": (
                    "<p><math>\\text{CaCO}_{3(\\text{c})} = \\text{CaO}_{(\\text{c})} "
                    "+ \\text{CO}_{2(\\text{g})}</math></p>"
                ),
                "skipped": False,
            },
            {"html": "<p><b>A. Calcite</b></p>", "skipped": False},
            {"html": _CALCITE_TABLE, "skipped": False},
            {"html": "<p><b>B. Aragonite</b></p>", "skipped": False},
            {
                "html": (
                    "<table><tr><th>T</th><th>log K</th><th>K</th></tr>"
                    "<tr><td>298.15</td><td>-22.661</td><td>2.19e-23</td></tr>"
                    "<tr><td>400</td><td>-14.707</td><td>1.97e-15</td></tr>"
                    "</table>"
                ),
                "skipped": False,
            },
            # Two-column band: both titles, then left body, then right body
            {"html": "<p><b>Cesium</b></p>", "skipped": False},
            {"html": "<p><b>Cobalt</b></p>", "skipped": False},
            {
                "html": (
                    "<p>Very little information on Cs<sub>2</sub>CO<sub>3</sub>. "
                    "Decomposition becomes noticeable near 880 K.</p>"
                ),
                "skipped": False,
            },
            {
                "html": (
                    "<p>Information on the thermal decomposition of CoCO<sub>3</sub> "
                    "is scarce.</p>"
                ),
                "skipped": False,
            },
        ]
    }
    path = tmp_path / "page-0023.ocr.json"
    path.write_text(json.dumps(ocr) + "\n", encoding="utf-8")

    sections = OcrBlockParser.sections_from_ocr_dir(
        tmp_path,
        source="30",
        printed_offset=8,
        pdf_pages=[23],
    )
    names = [s.name for s in sections]
    assert any("Calcite" in n for n in names)
    assert any("Aragonite" in n for n in names)
    assert "Cesium" in names
    assert "Cobalt" in names

    cesium = next(s for s in sections if s.name == "Cesium")
    cobalt = next(s for s in sections if s.name == "Cobalt")
    assert "Cs2CO3" in cesium.raw_text or "Cs" in (cesium.formula or "")
    assert "880" in cesium.raw_text
    assert "CoCO3" in cobalt.raw_text or cobalt.formula == "CoCO3"
    assert "880" not in cobalt.raw_text

    calcite = next(s for s in sections if s.table and "Calcite" in s.name)
    assert calcite.table[0].T_K == 298.15
    assert abs(calcite.table[0].logK - (-22.850)) < 1e-6
    T = EquilibriumInterpolate.temperature_K_at_P(calcite.table, P_atm=1e-3)
    assert T is not None and 800.0 < T < 900.0


def test_pdf_page_from_ocr_json_name() -> None:
    assert OcrBlockParser.pdf_page_from_name("page-0048.ocr.json") == 48
    assert OcrBlockParser.pdf_page_from_name("page-0007.txt") == 7
    assert OcrBlockParser.pdf_page_from_name("cache") is None


def test_sodium_merges_density_transitions_thermo_and_decomposition(
    tmp_path: Path,
) -> None:
    """Printed pp. 22–23: Sodium preamble + Density + Transitions + thermo + K(T)."""
    page30 = {
        "blocks": [
            {"html": "<p><b>Sodium</b></p>", "skipped": False},
            {
                "html": "<p>The literature on the phase transitions is somewhat contradictory.</p>",
                "skipped": False,
            },
            {
                "html": (
                    "<table><caption>Density of Na<sub>2</sub>CO<sub>3</sub></caption>"
                    "<tr><th>Phase</th><th>T</th><th>d</th></tr>"
                    "<tr><td>c</td><td>293</td><td>2.533</td></tr>"
                    "<tr><td>l</td><td>1137.9</td><td>1.9685</td></tr></table>"
                ),
                "skipped": False,
            },
            {"html": "<p>The liquid data are fitted by</p>", "skipped": False},
            {
                "html": (
                    "<p><math>d = 2.4797 - 0.4487 \\times 10^{-3} T "
                    "(1140 - 1280 \\text{ K})</math></p>"
                ),
                "skipped": False,
            },
        ]
    }
    page31 = {
        "blocks": [
            {"html": "<p><i>Transitions of Na<sub>2</sub>CO<sub>3</sub></i></p>", "skipped": False},
            {
                "html": (
                    "<table><tr><th>Phase change</th><th>T(K)</th></tr>"
                    "<tr><td>c, IV → c, III</td><td>629</td></tr></table>"
                ),
                "skipped": False,
            },
            {"html": "<p>Thermodynamic data (298.15 K)</p>", "skipped": False},
            {
                "html": (
                    "<table><tr><th></th><th>S°</th></tr>"
                    "<tr><td>Na2CO3</td><td>138.7</td></tr></table>"
                ),
                "skipped": False,
            },
            {"html": "<p><i>Decomposition of Na<sub>2</sub>CO<sub>3</sub></i></p>", "skipped": False},
            {
                "html": "<p><math>\\text{Na}_2\\text{CO}_{3(c)} = \\text{Na}_2\\text{O}_{(c)} + \\text{CO}_{2(g)}</math></p>",
                "skipped": False,
            },
            {
                "html": (
                    "<table><tr><th>T</th><th>log K</th><th>K</th></tr>"
                    "<tr><td></td><td>J deg-1</td><td></td></tr>"
                    "<tr><td>298.15</td><td>-48.462</td><td>3.45e-49</td></tr>"
                    "<tr><td>400</td><td>-34.131</td><td>7.40e-35</td></tr>"
                    "<tr><td>1600</td><td>-3.271</td><td>5.36e-4</td></tr>"
                    "<tr><td>1700</td><td>-2.682</td><td>2.08e-3</td></tr>"
                    "</table>"
                ),
                "skipped": False,
            },
            {"html": "<p><b>Strontium</b></p>", "skipped": False},
            {"html": "<p>SrCO3 has received little attention.</p>", "skipped": False},
        ]
    }
    (tmp_path / "page-0030.ocr.json").write_text(json.dumps(page30) + "\n")
    (tmp_path / "page-0031.ocr.json").write_text(json.dumps(page31) + "\n")

    sections = OcrBlockParser.sections_from_ocr_dir(
        tmp_path, source="30", printed_offset=8, pdf_pages=[30, 31]
    )
    sodium = next(s for s in sections if s.name == "Sodium")
    assert sodium.formula == "Na2CO3"
    assert sodium.pdf_pages == [30, 31]
    assert sodium.printed_pages == [22, 23]
    roles = [b["role"] for b in sodium.ocr_blocks]
    assert "density_table" in roles or "density_heading" in roles
    assert "density_fit" in roles
    assert "transitions_heading" in roles or "transitions_table" in roles
    assert "thermodynamic_data_heading" in roles or "thermodynamic_data_table" in roles
    assert "decomposition_heading" in roles
    assert "equilibrium_table" in roles or any(
        b.get("role") == "table" and "log" in b.get("text", "").casefold()
        for b in sodium.ocr_blocks
    )
    assert sodium.table and sodium.table[0].T_K == 298.15
    assert abs(sodium.table[0].logK - (-48.462)) < 1e-6
    T = EquilibriumInterpolate.temperature_K_at_P(sodium.table, P_atm=1e-3)
    assert T is not None and 1600.0 < T < 1700.0
    assert any(s.name == "Strontium" for s in sections)
    assert not any(s.name.startswith("Decomposition of Na") for s in sections)


def test_sulfate_total_pressure_table_from_html() -> None:
    html = (
        "<table><tr><th>T</th><th>SO2</th><th>O2</th><th>SO3</th><th>Total</th></tr>"
        "<tr><td>1400</td><td>1.35e-3</td><td>6.73e-4</td><td>2.18e-6</td><td>2.02 x 10-3</td></tr>"
        "<tr><td>1500</td><td>7.78e-3</td><td>3.89e-3</td><td>1.76e-5</td><td>1.17 x 10-2</td></tr>"
        "</table>"
    )
    pts = OcrBlockParser.tables_to_equilibrium_points([html], source="7")
    assert len(pts) >= 2
    assert pts[0].T_K == 1400.0
    assert abs(pts[0].P_atm - 2.02e-3) / 2.02e-3 < 0.05
