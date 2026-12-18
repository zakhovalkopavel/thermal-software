"""Solution datasets are written only from Surya page-NNNN.txt."""

from __future__ import annotations

import json
from pathlib import Path

from heat_treatment_data.solution_dataset_build import SolutionDatasetBuild


def _root(tmp_path: Path) -> Path:
    ocr = tmp_path / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-methods" / "ocr"
    ocr.mkdir(parents=True)
    return tmp_path


def _map(path: Path, pages: list[dict]) -> None:
    path.write_text(
        json.dumps({
            "steps": {
                "coefficients": [{
                    "sourceId": "aseyev-methods",
                    "ref": "AseyevMethods2001",
                    "pdfRel": "book.pdf",
                    "ocrPages": [row["pdfPage"] for row in pages],
                }],
            },
            "pages": pages,
        })
        + "\n",
        encoding="utf-8",
    )


def test_missing_surya_page_writes_nothing(tmp_path: Path) -> None:
    root = _root(tmp_path)
    page_map = tmp_path / "page-map.json"
    _map(page_map, [{
        "sourceId": "aseyev-methods",
        "pdfPage": 67,
        "step": "coefficients",
        "role": "coefficient",
        "topic": "density",
    }])
    solution = tmp_path / "solution"
    code = SolutionDatasetBuild.build(page_map, "coefficients", solution, root)
    assert code == 1
    assert not solution.exists()


def test_inline_ranges_ignore_signed_coefficients(tmp_path: Path) -> None:
    """``BaBr2 -0.278 … 5-45 25-90`` must not treat the signed A0 as a range."""
    root = _root(tmp_path)
    ocr = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-methods" / "ocr"
    (ocr / "page-0247.txt").write_text(
        "\n".join([
            "Table 6.2 Coefficients in (1.1)",
            r"Electrolyte A_0 \cdot 10^3 A_1 \cdot 10^4 A_2 \cdot 10^5 A_3 \cdot 10^6",
            "BaBr2 -0.278 1.459 18.01 -0.9 5-45 25-90 1.67 1.01",
            "BaCl2 8.282 2.045 3.24 -1.1 0-20 10-90 0.77 0.96",
        ]),
        encoding="utf-8",
    )
    page_map = tmp_path / "page-map.json"
    _map(page_map, [{
        "sourceId": "aseyev-methods",
        "pdfPage": 247,
        "step": "coefficients",
        "role": "coefficient",
        "topic": "viscosity",
    }])
    solution = tmp_path / "solution"
    assert SolutionDatasetBuild.build(page_map, "coefficients", solution, root) == 0
    document = json.loads(
        (solution / "aseyev-methods" / "viscosity-coefficients.json").read_text(encoding="utf-8")
    )
    assert document["basis"]["pages"] == [247]
    assert "pages" not in document["tables"][0]
    ba_br2 = document["tables"][0]["groups"][0]
    assert ba_br2["formula"] == "BaBr2"
    assert "page" not in ba_br2
    assert ba_br2["massPercentFrom"] == 5.0
    assert ba_br2["massPercentTo"] == 45.0
    assert ba_br2["celsiusFrom"] == 25.0
    assert ba_br2["celsiusTo"] == 90.0
    assert ba_br2["coefficients"]["a0"] == -0.278 * 1e-3


def test_coefficient_rows_checkpoints_and_scaled_surface_tension(tmp_path: Path) -> None:
    root = _root(tmp_path)
    ocr = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-methods" / "ocr"
    (ocr / "page-0067.txt").write_text(
        "\n".join([
            "Table 1.1 Coefficients in Eq. (1.1)",
            "A × 10^{3}",
            "AgClO4 7.9760 -0.0067 0.0835 0-35 0-100",
            r"\text{NaCl} 7.2181 -0.0057 0.0188 0-22 0-100",
            "NaNO, 1.0 2.0 3.0 0-10 0-20",
        ]),
        encoding="utf-8",
    )
    (ocr / "page-0180.txt").write_text(
        "\n".join([
            "Table 3.1 Coefficients in (3.2)",
            r"CaCl2 W_{0i} = -0.020638",
            r"W_{2i} = -59.9588 \text{ E-}2",
        ]),
        encoding="utf-8",
    )
    (ocr / "page-0039.txt").write_text(
        "\n".join([
            r"\sigma = \sigma_0 + 0.049 (1 - a_w) \quad (5.4)",
        ]),
        encoding="utf-8",
    )
    (ocr / "page-0040.txt").write_text(
        "\n".join([
            r"B = 235.6 \cdot 10^{-3} \quad T_0 = 647.15 \quad m = 1.256 \quad b = -0.625",
            "Using (5.5), we calculate the surface tension of water:",
        ]),
        encoding="utf-8",
    )
    (ocr / "page-0240.txt").write_text(
        "\n".join([
            "Table 6.1 Viscosities of a Ni(NO3)2 solution calculated by (6.6)-(6.9)",
            "t = 25 °C viscosity = 1.10",
            "t = 50 °C viscosity = 0.80",
        ]),
        encoding="utf-8",
    )
    pages = [
        {"sourceId": "aseyev-methods", "pdfPage": 67, "step": "coefficients", "role": "coefficient", "topic": "density"},
        {"sourceId": "aseyev-methods", "pdfPage": 180, "step": "coefficients", "role": "coefficient", "topic": "vapor-pressure"},
        {"sourceId": "aseyev-methods", "pdfPage": 39, "step": "coefficients", "role": "formula", "topic": "formula"},
        {"sourceId": "aseyev-methods", "pdfPage": 40, "step": "coefficients", "role": "formula", "topic": "formula"},
        {"sourceId": "aseyev-methods", "pdfPage": 240, "step": "coefficients", "role": "checkpoint", "topic": "viscosity"},
    ]
    page_map = tmp_path / "page-map.json"
    _map(page_map, pages)
    solution = tmp_path / "solution"
    code = SolutionDatasetBuild.build(page_map, "coefficients", solution, root)
    assert code == 0
    density = json.loads((solution / "aseyev-methods" / "density-coefficients.json").read_text(encoding="utf-8"))
    assert density["basis"]["pages"] == [67]
    assert "pages" not in density["tables"][0]
    groups = density["tables"][0]["groups"]
    formulas = [group["formula"] for group in groups]
    assert formulas == ["AgClO4", "NaCl"]
    assert "page" not in groups[0]
    assert groups[0]["coefficients"]["a0"] == 7.9760 * 1e-3
    assert groups[1]["coefficients"]["a0"] == 7.2181 * 1e-3
    vapor = json.loads((solution / "aseyev-methods" / "vapor-pressure-coefficients.json").read_text(encoding="utf-8"))
    coefficients = vapor["tables"][0]["groups"][0]["coefficients"]
    assert coefficients["w0"] == -0.020638
    assert coefficients["w2"] == -59.9588 * 1e-2
    surface = json.loads((solution / "aseyev-methods" / "surface-tension-coefficients.json").read_text(encoding="utf-8"))
    assert surface["constants"]["factor"] == 0.049
    assert surface["constants"]["B"] == 0.2356
    assert surface["constants"]["b"] == -0.625
    assert surface["content"] == "coefficients"
    checkpoints = json.loads((solution / "aseyev-methods" / "checkpoints.json").read_text(encoding="utf-8"))
    assert checkpoints["content"] == "checkpoints"
    assert len(checkpoints["tables"][0]["mixtures"][0]["points"]) == 2
    gaps = json.loads(
        (root / "tmp" / "reports" / "python" / "heat-treatment" / "solution-ocr" / "dataset-gaps-coefficients.json")
        .read_text(encoding="utf-8")
    )
    assert gaps["unresolved"][0]["page"] == 67


def test_isotherm_surface_tension_and_equilibria_rows(tmp_path: Path) -> None:
    root = _root(tmp_path)
    props = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-properties" / "ocr"
    props.mkdir(parents=True)
    (props / "page-0594.txt").write_text(
        "\n".join([
            r"2.253 Surface tension of RbF solutions, 10^{-3} N/m, t = 25^\circ\text{C}",
            "Mass content, c, %",
            "2.0 4.0",
            "72.30 72.63",
        ]),
        encoding="utf-8",
    )
    eq = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-equilibria" / "ocr"
    eq.mkdir(parents=True)
    (eq / "page-0070.txt").write_text(
        "\n".join([
            "Table 2.5a Vapor pressure (Pa), activity of water, and osmotic coefficients over BaBr2 solutions",
            "c, % m, mol/kg Temperature, °C",
            "25",
            "p aw φ",
            "4.00 0.140 3146 0.9935 0.8552",
            "Temperature, °C",
            "50 55",
            "p aw φ p aw φ",
            "15.00 0.594 11600 0.9405 1.9127 13815 0.8777 4.0640",
        ]),
        encoding="utf-8",
    )
    page_map = tmp_path / "page-map.json"
    page_map.write_text(
        json.dumps({
            "steps": {
                "surface-tension": [{
                    "sourceId": "aseyev-properties",
                    "ref": "AseyevProperties1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [594],
                }],
                "equilibria": [{
                    "sourceId": "aseyev-equilibria",
                    "ref": "AseyevEquilibria1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [70],
                }],
            },
            "pages": [
                {
                    "sourceId": "aseyev-properties",
                    "pdfPage": 594,
                    "step": "surface-tension",
                    "role": "measurement",
                    "topic": "surface-tension",
                },
                {
                    "sourceId": "aseyev-equilibria",
                    "pdfPage": 70,
                    "step": "equilibria",
                    "role": "measurement",
                    "topic": "equilibria",
                },
            ],
        })
        + "\n",
        encoding="utf-8",
    )
    solution = tmp_path / "solution"
    assert SolutionDatasetBuild.build(page_map, "surface-tension", solution, root) == 0
    sigma = json.loads(
        (solution / "aseyev-properties" / "RbF.json").read_text(encoding="utf-8")
    )
    assert sigma["solute"] == "RbF"
    assert sigma["properties"] == ["surfaceTension"]
    assert sigma["basis"]["pages"] == [594]
    assert sigma["groups"][0]["massPercent"] == 2.0
    assert sigma["groups"][0]["points"][0]["surfaceTension"] == 0.0723
    assert "page" not in sigma["groups"][0]["points"][0]
    assert SolutionDatasetBuild.build(page_map, "equilibria", solution, root) == 0
    equilibria = json.loads(
        (solution / "aseyev-equilibria" / "BaBr2.json").read_text(encoding="utf-8")
    )
    assert equilibria["properties"] == ["vaporPressure", "waterActivity", "osmoticCoefficient"]
    points = [
        point
        for group in equilibria["groups"]
        for point in group["points"]
    ]
    assert points[0]["vaporPressure"] == 3146.0
    assert "waterActivity" in points[0] and "osmoticCoefficient" in points[0]
    assert {point["celsius"] for point in points} == {25.0, 50.0, 55.0}
    assert not (solution / "aseyev-properties" / "measurements.json").exists()


def test_measurement_grid_applies_the_printed_scale(tmp_path: Path) -> None:
    root = _root(tmp_path)
    ocr = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-properties" / "ocr"
    ocr.mkdir(parents=True)
    (ocr / "page-0410.txt").write_text(
        "\n".join([
            "2.127a Surface tension of BaBr2 solutions, 10^{-3} N/m",
            "Temperature, °C",
            "25 50",
            "10.0 72.05 70.00",
            "20.0 73.00 71.00",
        ]),
        encoding="utf-8",
    )
    (ocr / "page-0080.txt").write_text(
        "\n".join([
            "2.12 Thermal conductivity of BaBr2 solutions, W/(m·K)",
            "Temperature, °C",
            "25 50",
            "10.0 0.580 0.600",
        ]),
        encoding="utf-8",
    )
    page_map = tmp_path / "page-map.json"
    page_map.write_text(
        json.dumps({
            "steps": {
                "surface-tension": [{
                    "sourceId": "aseyev-properties",
                    "ref": "AseyevProperties1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [410],
                }],
                "thermal-conductivity": [{
                    "sourceId": "aseyev-properties",
                    "ref": "AseyevProperties1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [80],
                }],
            },
            "pages": [
                {
                    "sourceId": "aseyev-properties",
                    "pdfPage": 410,
                    "step": "surface-tension",
                    "role": "measurement",
                    "topic": "surface-tension",
                },
                {
                    "sourceId": "aseyev-properties",
                    "pdfPage": 80,
                    "step": "thermal-conductivity",
                    "role": "measurement",
                    "topic": "thermal-conductivity",
                },
            ],
        })
        + "\n",
        encoding="utf-8",
    )
    solution = tmp_path / "solution"
    assert SolutionDatasetBuild.build(page_map, "surface-tension", solution, root) == 0
    assert SolutionDatasetBuild.build(page_map, "thermal-conductivity", solution, root) == 0
    document = json.loads(
        (solution / "aseyev-properties" / "BaBr2.json").read_text(encoding="utf-8")
    )
    assert document["content"] == "measurements"
    assert document["solute"] == "BaBr2"
    assert document["properties"] == ["surfaceTension", "thermalConductivity"]
    assert document["basis"]["pages"] == [80, 410]
    group = next(item for item in document["groups"] if item["massPercent"] == 10.0)
    shared = next(point for point in group["points"] if point["celsius"] == 25.0)
    assert shared["surfaceTension"] == 0.07205
    assert shared["thermalConductivity"] == 0.580
    assert "page" not in shared and "pages" not in shared
    assert not (solution / "aseyev-properties" / "measurements.json").exists()
    assert "calculated" not in document


def test_dual_caption_page_keeps_properties_apart(tmp_path: Path) -> None:
    """A page with both σ and λ captions must not store σ numbers as λ."""
    root = _root(tmp_path)
    ocr = root / "tmp" / "reports" / "python" / "heat-treatment" / "aseyev-properties" / "ocr"
    ocr.mkdir(parents=True)
    (ocr / "page-0407.txt").write_text(
        "\n".join([
            "2.122 Thermal conductivity of ZnSO4 solutions, W/(m·K) [2, 3, 8-10] (Continued)",
            "c, % Temperature, °C",
            "35 40",
            "22.0 0.590 0.600",
            "2.253 Surface tension of AgNO3 solutions, 10^{-3} N/m, t = 25^\\circ\\text{C}",
            "Mass content, c, %",
            "1.0 2.0",
            "72.07 72.16",
        ]),
        encoding="utf-8",
    )
    page_map = tmp_path / "page-map.json"
    page_map.write_text(
        json.dumps({
            "steps": {
                "surface-tension": [{
                    "sourceId": "aseyev-properties",
                    "ref": "AseyevProperties1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [407],
                }],
                "thermal-conductivity": [{
                    "sourceId": "aseyev-properties",
                    "ref": "AseyevProperties1999",
                    "pdfRel": "book.pdf",
                    "ocrPages": [407],
                }],
            },
            "pages": [
                {
                    "sourceId": "aseyev-properties",
                    "pdfPage": 407,
                    "step": "surface-tension",
                    "role": "measurement",
                    "topic": "surface-tension",
                },
                {
                    "sourceId": "aseyev-properties",
                    "pdfPage": 407,
                    "step": "thermal-conductivity",
                    "role": "measurement",
                    "topic": "thermal-conductivity",
                },
            ],
        })
        + "\n",
        encoding="utf-8",
    )
    solution = tmp_path / "solution"
    assert SolutionDatasetBuild.build(page_map, "surface-tension", solution, root) == 0
    assert SolutionDatasetBuild.build(page_map, "thermal-conductivity", solution, root) == 0
    ag = json.loads((solution / "aseyev-properties" / "AgNO3.json").read_text(encoding="utf-8"))
    zn = json.loads((solution / "aseyev-properties" / "ZnSO4.json").read_text(encoding="utf-8"))
    assert ag["properties"] == ["surfaceTension"]
    assert zn["properties"] == ["thermalConductivity"]
    assert ag["groups"][0]["points"][0]["surfaceTension"] == 0.07207
    assert "thermalConductivity" not in ag["groups"][0]["points"][0]
    assert zn["groups"][0]["points"][0]["thermalConductivity"] == 0.590
    assert "surfaceTension" not in zn["groups"][0]["points"][0]
    assert not (solution / "aseyev-properties" / "measurements.json").exists()
