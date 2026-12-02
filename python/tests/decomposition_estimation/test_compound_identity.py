"""
Tests for CompoundIdentity matching helpers (Hill keys, aliases, Stern expansion).
"""
from __future__ import annotations

from decomposition_estimation.compound_identity import CompoundIdentity


def test_hill_key_conventional_and_hill() -> None:
    assert CompoundIdentity.hill_key("CaCO3") == "CCaO3"
    assert CompoundIdentity.hill_key("CCaO3") == "CCaO3"
    assert CompoundIdentity.hill_key("Al2(SO4)3") == CompoundIdentity.hill_key("Al2S3O12")


def test_repair_ocr_al2so43() -> None:
    assert CompoundIdentity.repair_formula("Al2SO43") == "Al2(SO4)3"
    assert CompoundIdentity.hill_key("Al2SO43") == CompoundIdentity.hill_key("Al2(SO4)3")
    assert CompoundIdentity.repair_formula("Calcium") is None


def test_name_aliases_parenthetical() -> None:
    aliases = CompoundIdentity.name_aliases("Chloroethane (ethyl chloride)")
    assert "chloroethane" in aliases
    assert "ethyl chloride" in aliases
    # Oxidation-state parens must not yield bare metal aliases.
    cobalt = CompoundIdentity.name_aliases("Cobalt(II) chloride dihydrate")
    assert "cobalt(ii) chloride dihydrate" in cobalt
    assert "cobalt" not in cobalt


def test_stern_salt_names_by_ref() -> None:
    carb = CompoundIdentity.stern_salt_names("Calcium", "SternNSRDS30")
    assert carb == frozenset({"calcium carbonate"})
    sulf = CompoundIdentity.stern_salt_names("Calcium", "SternNSRDS7")
    assert "calcium sulfate" in sulf
    assert "calcium sulphate" in sulf
    assert "calcium" not in sulf
