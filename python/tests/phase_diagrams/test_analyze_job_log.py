"""Analyze job logs stream extract progress and do not stay running after a restart."""
from __future__ import annotations

from source_extract.jobs.job_record import JobRecord
from source_extract.jobs.job_runner import JobRunner
from source_extract.jobs.job_state import JobState
from source_extract.diagrams.builders.binary_calibrator import calibrate_binary
from source_extract.diagrams.config.diagram_config import DiagramConfig
from source_extract.diagrams.detection.ink_mask import ink_mask
from source_extract.jobs.job_store import JobStore

from phase_diagrams.builders.binary_system_builder import build_binary_system
from phase_diagrams.cli.cli_process import run_cli_process
from phase_diagrams.cli.extract_progress import extract_progress
from phase_diagrams.cli.job_log_writer import JobLogWriter

import pd_helpers


def test_extract_progress_reaches_the_job_log_immediately(capsys):
    lines: list[str] = []
    writer = JobLogWriter(lines.append)
    extract_progress("tracing ice end:ice→mgcl2-eutectic")
    printed = capsys.readouterr().out
    writer.write(printed)
    assert lines == ["[extract] tracing ice end:ice→mgcl2-eutectic"]


def test_curve_fit_build_prints_each_traced_and_fitted_branch(binary_image, capsys):
    data = pd_helpers.binary_config_dict()
    data["curveFit"] = True
    config = DiagramConfig.from_dict(data, name="test")
    mask = ink_mask(binary_image)
    result = calibrate_binary(mask, config)
    build_binary_system(config, binary_image, mask, result, None, {"compounds": []}, (1200, 1000))
    printed = capsys.readouterr().out
    assert "[extract] tracing " in printed
    assert "[extract] fitting " in printed
    assert "anchors" in printed


def test_job_log_writer_forwards_a_line_before_the_command_finishes():
    lines: list[str] = []
    writer = JobLogWriter(lines.append)
    writer.write("[calibrate] h2o-mgcl2: frame\n")
    assert lines == ["[calibrate] h2o-mgcl2: frame"]
    writer.write("partial")
    assert lines == ["[calibrate] h2o-mgcl2: frame"]
    writer.flush()
    assert lines[-1] == "partial"


def test_analyze_cli_runs_outside_the_server_interpreter(monkeypatch):
    def stale_main(argv=None):
        raise AssertionError("Analyze must not reuse modules already imported by the server")

    monkeypatch.setattr("phase_diagrams.cli.main.main", stale_main)
    lines: list[str] = []
    code = run_cli_process(["--help"], lines.append)
    assert code == 0
    assert any("extract" in line for line in lines)


def test_runner_fails_a_job_left_running_by_a_restart(tmp_path):
    store = JobStore(root=tmp_path)
    record = JobRecord(command_id="extract", params={"system": "h2o-mgcl2"})
    record.state = JobState.RUNNING
    record.append_log("Starting extract")
    store.save(record)

    JobRunner(store=store, max_workers=1)

    loaded = store.load(record.job_id)
    assert loaded.state == JobState.FAILED
    assert loaded.error == "Job interrupted by a server restart"
    assert loaded.log_lines[-1] == "ERROR: job interrupted by a server restart"
