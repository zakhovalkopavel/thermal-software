"""
Header-aware Stern density / transitions / free-energy records.

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.parse_salt_sections import EquilibriumPoint, SaltSection
from stern_nsrds.stern_structured_tables import SternStructuredTables


def test_density_phase_c_solid_l_liquid_and_carry_forward() -> None:
    blocks = [
        {
            "role": "density_table",
            "text": "Density of Na2CO3",
            "rows": [
                ["Density of Na2CO3"],
                ["Phase", "T", "d", "References"],
                ["c", 293, "2.533 g ml-1", "9, Vol. I"],
                ["l", 1137.9, "1.9685 gcm-3", 75],
                [None, 1146.2, 1.9666, None],
            ],
        },
        {"role": "density_fit", "text": "d = 2.4797 - 0.4487 x 10-3 T (1140 - 1280 K)"},
    ]
    density = SternStructuredTables.parse_density(blocks)
    assert density is not None
    # ocr_blocks rows: units peeled into their own column
    assert blocks[0]["rows"][2] == ["c", 293, 2.533, "g ml-1", None, "9, Vol. I"]
    assert blocks[0]["rows"][3][2] == 1.9685
    assert blocks[0]["rows"][3][3] == "g cm-3"
    assert blocks[0]["rows"][4][2] == 1.9666
    assert blocks[0]["rows"][4][3] == "g cm-3"
    assert density["phase_legend"]["c"] == "condensed (solid)"
    assert density["phase_legend"]["l"] == "liquid"
    assert density["records"][0]["phase"] == "c"
    assert density["records"][0]["d"] == 2.533
    assert density["records"][0]["d_unit"] == "g ml-1"
    assert density["records"][1]["phase"] == "l"
    assert density["records"][1]["d_unit"] == "g cm-3"
    assert density["records"][1]["references"] == 75
    assert density["records"][2]["phase"] == "l"
    assert density["records"][2]["references"] == 75
    assert "liquid_fit" in density


def test_density_xray_note_and_phase_detail() -> None:
    blocks = [
        {
            "role": "density_table",
            "rows": [
                ["Phase", "T(K)", "d", "References"],
                ["c", 293, 4.287, 15],
                ["c (witherite)", 299, "4.308 (x-ray)", "123a"],
                ["c (cubic)", 1348, "3.889 (x-ray)", "123c"],
            ],
        }
    ]
    density = SternStructuredTables.parse_density(blocks)
    assert density is not None
    assert blocks[0]["rows"][1] == ["c", 293, 4.287, None, None, 15]
    assert blocks[0]["rows"][2] == [
        "c (witherite)",
        299,
        4.308,
        None,
        "x-ray",
        "123a",
    ]
    assert blocks[0]["rows"][3][2] == 3.889
    assert blocks[0]["rows"][3][4] == "x-ray"
    assert len(density["records"]) == 3
    assert density["records"][1]["d"] == 4.308
    assert density["records"][1]["d_note"] == "x-ray"
    assert density["records"][1]["phase_detail"] == "witherite"
    assert density["records"][2]["phase_detail"] == "cubic"


def test_transitions_columns() -> None:
    blocks = [
        {"role": "transitions_heading", "text": "Transitions of Na2CO3"},
        {
            "role": "transitions_table",
            "rows": [
                ["Phase change", "T (K)", "Delta H", "References"],
                [None, None, "kJ mol-1", None],
                ["c, IV → c, III", 629, None, 1],
                ["c, I → 1", "1129 ± 2", 31, "75, 77, 112"],
            ],
        },
    ]
    tr = SternStructuredTables.parse_transitions(blocks)
    assert tr is not None
    assert tr["records"][0]["phase_change"] == "c, IV → c, III"
    assert tr["records"][0]["T_K"] == 629
    last = tr["records"][-1]
    assert last["phase_change"] == "c, I → l"
    assert last["T_K"] == 1129
    assert last["T_K_uncertainty"] == 2
    assert last["delta_H"] == 31


def test_baco3_braced_forward_reverse_shares_deltaH_deltaS() -> None:
    """Stern braces T_direct/T_reverse; ΔH and ΔS apply to both."""
    html = (
        "<table><tr><th>Phase change</th><th>T(K)</th><th>Delta H</th>"
        "<th>Delta S</th><th>References</th></tr>"
        "<tr><th></th><th></th><th>kJ mol-1</th><th>J mol-1 deg-1</th><th></th></tr>"
        "<tr><td>c,orthorhombic (γ) → c,hexagonal (β)</td>"
        "<td>1076}</td><td>14.9</td><td>13.7</td><td>1, 86</td></tr>"
        "<tr><td>c,orthorhombic (γ) ← c,hexagonal (β)</td>"
        "<td>1023}</td><td></td><td></td><td></td></tr>"
        "<tr><td>c,hexagonal (β) → c,cubic (α)</td>"
        "<td>1249}</td><td>3.</td><td></td><td>4, 86</td></tr>"
        "<tr><td>c,hexagonal (β) ← c,cubic (α)</td>"
        "<td>1228}</td><td></td><td></td><td></td></tr>"
        "<tr><td>c(α) → 1</td><td>1653}</td><td></td><td></td><td>1</td></tr>"
        "</table>"
    )
    blocks = [
        {"role": "transitions_heading", "text": "Transitions of BaCO3"},
        {"role": "transitions_table", "html": html, "rows": []},
    ]
    tr = SternStructuredTables.parse_transitions(blocks)
    assert tr is not None
    assert tr["records"][0]["T_K"] == 1076
    assert tr["records"][0]["direction"] == "forward"
    assert tr["records"][0]["delta_H"] == 14.9
    assert tr["records"][0]["delta_S"] == 13.7
    assert tr["records"][0]["T_pair"] == [1076, 1023]
    assert tr["records"][1]["T_K"] == 1023
    assert tr["records"][1]["direction"] == "reverse"
    assert tr["records"][1]["delta_H"] == 14.9
    assert tr["records"][1]["delta_S"] == 13.7
    assert tr["records"][1]["references"] == "1, 86"
    assert tr["records"][2]["T_pair"] == [1249, 1228]
    assert tr["records"][3]["delta_H"] == 3.0
    assert tr["records"][3]["references"] == "4, 86"
    assert "→ l" in (tr["records"][4]["phase_change"] or "")


def test_decomposition_seven_columns_no_p_atm() -> None:
    blocks = [
        {
            "role": "equilibrium_table",
            "rows": [
                ["T", "Na2O", "Na2CO3", "Reaction"],
                ["fef", "fef", "Delta fef", "Delta G_T", "log K", "K"],
                [None, "J deg-1", "J deg-1", "J deg-1", "kJ", None, None],
                [298.15, -75.27, -138.78, -150.11, 276.62, -48.462, 3.45e-49],
                [400, -78.19, -143.32, -150.01, 261.36, -34.131, 7.40e-35],
            ],
        }
    ]
    section = SaltSection(
        salt_id="sodium",
        name="Sodium",
        formula="Na2CO3",
        reaction="Na2CO3(s) = Na2O(s) + CO2(g)",
        K_equals="P_CO2",
        ocr_blocks=blocks,
        table=[
            EquilibriumPoint(T_K=298.15, logK=-48.462, K=3.45e-49, P_atm=None),
        ],
    )
    SternStructuredTables.attach_to_section(section)
    assert section.decomposition is not None
    assert section.decomposition["columns"] == [
        "T_K",
        "oxide_fef",
        "salt_fef",
        "delta_fef",
        "delta_G_kJ",
        "logK",
        "K",
    ]
    row0 = section.decomposition["records"][0]
    assert row0["T_K"] == 298.15
    assert row0["oxide_fef"] == -75.27
    assert row0["logK"] == -48.462
    assert "P_atm" not in row0
    payload = section.to_dict()
    assert "P_atm" not in payload["table"][0]
    assert payload["table"][0]["salt_fef"] == -138.78
