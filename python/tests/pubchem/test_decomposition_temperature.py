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
