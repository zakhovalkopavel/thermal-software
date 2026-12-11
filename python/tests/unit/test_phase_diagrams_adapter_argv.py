"""phase_diagrams adapter argv bridging."""

from __future__ import annotations

from phase_diagrams.adapter import PhaseDiagramsAdapter


def test_to_argv_extract() -> None:
    argv = PhaseDiagramsAdapter._to_argv(
        "extract",
        {"system": "mgo-sio2", "dataset": "shared/processed/phase-diagrams", "verbose": True},
    )
    # Parent flags before the subcommand (argparse parent parser).
    assert argv[0] == "--dataset"
    assert argv[1] == "shared/processed/phase-diagrams"
    assert "--verbose" in argv
    cmd_at = argv.index("extract")
    assert argv[cmd_at + 1] == "mgo-sio2"
    assert argv.index("--dataset") < cmd_at
    assert argv.index("--verbose") < cmd_at


def test_to_argv_auto_globals_before_command() -> None:
    argv = PhaseDiagramsAdapter._to_argv(
        "auto",
        {
            "system": "Al2O3-TiO2-SiO2",
            "step": 100.0,
            "dataset": "/app/shared/processed/phase-diagrams",
            "work_dir": "/app/reports/phase-diagrams",
        },
    )
    cmd_at = argv.index("auto")
    assert argv.index("--dataset") < cmd_at
    assert argv.index("--work-dir") < cmd_at
    assert argv[cmd_at + 1] == "Al2O3-TiO2-SiO2"
    assert argv[argv.index("--step") + 1] == "100.0"
    assert argv.index("--step") > cmd_at


def test_adapter_identity() -> None:
    adapter = PhaseDiagramsAdapter()
    assert adapter.adapter_id == "phase-diagrams"
    assert "extract" in adapter.capabilities.commands
