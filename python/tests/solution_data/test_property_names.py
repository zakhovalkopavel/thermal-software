"""Property id → kebab-case folder names."""

from solution_data.property_names import PropertyNames


def test_camel_case_to_kebab() -> None:
    assert PropertyNames.to_kebab("thermalConductivity") == "thermal-conductivity"
    assert PropertyNames.to_kebab("heatCapacity") == "heat-capacity"
    assert PropertyNames.to_kebab("density") == "density"
