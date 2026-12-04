"""DecompositionTemperature parsing from PubChem experimental strings."""
from __future__ import annotations

from pubchem.decomposition_temperature import DecompositionTemperature
from pubchem.experimental_value import ExperimentalCitation, ExperimentalProperty, ExperimentalQuantity
from pubchem.pubchem_answer import PubchemAnswer
from pubchem.pubchem_query import PubchemQuery
from pubchem.pubchem_record import PubchemRecord
from pubchem.pubchem_view import PubchemView


def test_to_kelvin_converts_celsius_fahrenheit_and_kelvin():
    assert DecompositionTemperature.to_kelvin(ExperimentalQuantity(210, "°C")) == 483.15
    assert DecompositionTemperature.to_kelvin(ExperimentalQuantity(32, "°F")) == 273.15
    assert DecompositionTemperature.to_kelvin(ExperimentalQuantity(500, "K")) == 500.0
    assert DecompositionTemperature.to_kelvin(ExperimentalQuantity(1.7, "g/cm³")) is None


def test_from_texts_reads_decomposition_at_temperature():
    temps = DecompositionTemperature.from_texts([
        "Decomposes @ 210 °C, with evolution of nitrous oxide.",
        "Decomposes at 200-260 °C",
    ])
    assert temps[0] == 483.15
    assert 473.15 in temps
    assert 533.15 in temps


def test_from_texts_prefers_explicit_decomposition_temp_over_ambient():
    """Urea-style HSDB mix: ambient @ 25 °C must not become primary Td."""
    temps = DecompositionTemperature.from_texts([
        "When heated to decomposition it emits toxic fumes of nitrogen oxides. | "
        "Latent heat of sublimation = 87.9 kJ/mol @ 25 °C; Heat of formation = -333.7 kJ/mol "
        "@ 25 °C; Decomposition temp = 135 °C | Decomposes (NTP, 1992) | Decomposes"
    ])
    assert temps == [408.15]


def test_from_texts_reads_temperature_before_decomposes_marker():
    temps = DecompositionTemperature.from_texts([
        "At about 825 °C it decomposes into calcium oxide and carbon dioxide",
        "650 °C (decomp to cupric oxide)",
        "290 °C (decomposes)",
        "554 °F at 760 mmHg (decomposes) (NTP, 1992)",
    ])
    assert temps[0] == 1098.15
    assert 923.15 in temps
    assert 563.15 in temps


def test_from_texts_reads_decomposing_when_heated_over():
    temps = DecompositionTemperature.from_texts([
        "Sodium bicarbonate starts decomposing when heated over 50 °C, releasing CO2.",
    ])
    assert temps == [323.15]


def test_from_texts_ignores_ambient_without_explicit_td_cue():
    temps = DecompositionTemperature.from_texts([
        "Half life of 2.5 days (pH 9, 25 °C) | When heated to decomp it emits toxic fumes.",
        "On hydrolysis (25 °C) DT50 = 11 days (pH 3).",
    ])
    assert temps == []


def test_from_record_prefers_decomposition_heading():
    query = PubchemQuery.cas("6484-52-2")
    answer = PubchemAnswer(
        "2026-11-30T00:00:00+00:00",
        200,
        query.url,
        {"PropertyTable": {"Properties": [{
            "CID": 22985, "MolecularFormula": "H4N2O3", "MolecularWeight": "80.044",
            "Title": "Ammonium nitrate",
        }]}},
    )
    view = PubchemView(
        22985,
        "2026-11-30T00:00:00+00:00",
        200,
        "https://pubchem.ncbi.nlm.nih.gov/compound/22985",
        values=(
            ExperimentalProperty(
                "Decomposition",
                (ExperimentalCitation("Decomposes @ 210 °C", (ExperimentalQuantity(210, "°C"),)),),
            ),
            ExperimentalProperty(
                "Boiling Point",
                (ExperimentalCitation("Decomposes at 200-260 °C", ()),),
            ),
        ),
    )
    record = PubchemRecord(query, "inorganic", answer, experimental=(view,))
    primary, temps, texts = DecompositionTemperature.from_record(record)
    assert primary == 483.15
    assert "Decomposes @ 210 °C" in texts
    assert any("200-260" in text for text in texts)
    assert 473.15 in temps
