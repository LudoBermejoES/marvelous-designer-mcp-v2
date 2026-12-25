"""Host-only regressions for failures met while recording and exporting a real garment."""

import ast
import asyncio
import json
import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path
from types import SimpleNamespace

import pytest

from marvd_mcp.shared.api_returns import prepare_void_return, return_contract_available
from marvd_mcp.shared.codec import digest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills" / "md-garment-authoring" / "scripts"))
EMPTY = (-3.4028234663852886e38, -3.4028234663852886e38)


@pytest.mark.parametrize(
    "end,before,after,state",
    [
        # Measured on MD 2026.1.237: recording adds a layer in front of the avatar's own.
        (98.0, [(0.0, 98.0)], [(0.0, 97.99901939928532), (0.0, 98.0)], "passed"),
        (205.0, [(0.0, 205.0)], [(0.0, 204.99794874340296), (0.0, 205.0)], "passed"),
        (205.0, [(0.0, 205.0)], [(0.0, 205.0)], "failed"),
        (205.0, [(0.0, 205.0)], [(0.0, 120.0), (0.0, 205.0)], "failed"),
    ],
)
def test_recording_needs_a_new_layer_that_covers_the_range(end, before, after, state):
    layers = {"rows": before}

    def layer_range(index):
        return layers["rows"][index] if index < len(layers["rows"]) else EMPTY

    module = SimpleNamespace(GetAnimationLayerFrameRange=layer_range)
    operation = {"module": "utility_api", "function": "RunAnimationRecording", "args": [0.0, end]}
    assert return_contract_available("utility_api", "RunAnimationRecording", "VoidReadback")
    verify = prepare_void_return(operation, "VoidReadback", lambda name: module)
    layers["rows"] = after
    result = verify(None)
    assert result["state"] == state
    assert (result["reason_code"] == "RECORDED_LAYER_NOT_OBSERVED") is (state == "failed")


def dispatcher(names, namespace):
    path = ROOT / "plugin" / "marvd_mcp_dispatcher.py"
    nodes = [
        n
        for n in ast.parse(path.read_text(encoding="utf-8")).body
        if isinstance(n, ast.FunctionDef) and n.name in names
    ]
    assert {n.name for n in nodes} == set(names)
    exec(compile(ast.Module(body=nodes, type_ignores=[]), str(path), "exec"), namespace)
    return namespace


@pytest.fixture
def export_path(tmp_path):
    output = tmp_path / "Approved"
    output.mkdir()
    grant = {"runtime_root": str(tmp_path), "allowed_output_roots": [str(output)]}
    with closing(sqlite3.connect(tmp_path / "jobs.sqlite3")) as db, db:
        db.execute("CREATE TABLE authoring_sessions (grant_id TEXT, grant_json TEXT)")
        db.execute("INSERT INTO authoring_sessions VALUES (?,?)", ("g", json.dumps(grant)))
    modules = {
        "authoring_scope": SimpleNamespace(authority_root=lambda: tmp_path),
        "codec": SimpleNamespace(digest=digest),
    }
    check = dispatcher(
        {"_ordinary_export_path"},
        {
            "Path": Path,
            "os": os,
            "json": json,
            "STATE_ROOT": tmp_path,
            "_shared_module": modules.__getitem__,
        },
    )["_ordinary_export_path"]

    def call(path, function="ExportAlembicW"):
        return check(
            {
                "operation": {
                    "kind": "api",
                    "module": "export_api",
                    "function": function,
                    "args": [str(path)],
                    "kwargs": {},
                },
                "authoring_context": {"grant_id": "g", "grant_sha256": digest(grant)},
            }
        )

    return call, output


def test_export_path_is_checked_without_the_file_existing(export_path, tmp_path):
    call, output = export_path
    assert call(output / "new.abc") == output / "new.abc"
    with pytest.raises(RuntimeError, match="FOLDER_MISSING"):
        call(output / "missing" / "new.abc")
    (output / "old.abc").write_bytes(b"x")
    assert call(output / "old.abc") == output / "old.abc"  # overwriting stays allowed
    with pytest.raises(RuntimeError, match="OUTSIDE_APPROVED_ROOT"):
        call(tmp_path / "elsewhere.abc")
    with pytest.raises(RuntimeError, match="OUTSIDE_APPROVED_ROOT"):
        call(output / ".." / "elsewhere.abc")
    assert call(tmp_path / "elsewhere.png", function="ExportSnapshot3D") is None


def test_dispatcher_checks_the_export_path_before_any_native_call():
    text = (ROOT / "plugin" / "marvd_mcp_dispatcher.py").read_text(encoding="utf-8")
    fingerprint = text.index("if expected and expected != _scene_fingerprint()")
    assert text.rindex("_ordinary_export_path(request)", 0, fingerprint) > text.index(
        "admit_native("
    )


def test_grant_roots_include_the_folders_the_user_trusted(tmp_path, monkeypatch):
    from marvd_mcp.bootstrap import create_offline_runtime
    from marvd_mcp.engine import Engine

    engine = Engine(create_offline_runtime(state_root=tmp_path / "state"))
    project = (tmp_path / "project").resolve()
    assert str(project) not in engine._grant_output_roots()
    monkeypatch.setenv("MARVD_MCP_TRUSTED_ROOTS", os.pathsep.join([str(project), "relative"]))
    roots = engine._grant_output_roots()
    assert str(project) in roots and all(Path(root).is_absolute() for root in roots)
    assert len(roots) == len(set(roots))


def test_folders_wider_than_a_project_are_never_trusted(tmp_path, monkeypatch):
    from marvd_mcp import path_policy

    state = tmp_path / "data" / "state"
    monkeypatch.setattr(path_policy, "STATE_ROOT", state)
    project = tmp_path / "project"
    wide = [Path(tmp_path.anchor), Path.home(), Path.home().parent, state.parent, state]
    monkeypatch.setenv("MARVD_MCP_TRUSTED_ROOTS", os.pathsep.join(map(str, [*wide, project])))
    assert path_policy.trusted_roots() == (project.resolve(),)


def test_english_submenu_title_is_known_to_both_ui_routes():
    from marvd_mcp import config, ui, ui_worker

    assert {"Plug-in", "Plugins", "플러그인"} <= config.PLUGIN_MENU_TITLES
    assert ui.PLUGIN_MENU_TITLES is config.PLUGIN_MENU_TITLES
    assert ui_worker.PLUGIN_MENU_TITLES is config.PLUGIN_MENU_TITLES


@pytest.mark.parametrize("covered", [False, True])
def test_dispatcher_is_found_late_but_never_through_a_covering_window(monkeypatch, covered):
    from marvd_mcp import ui

    clicks, reads = [], []

    class Item:
        def __init__(self, title):
            self.title = title

        def rectangle(self):
            return SimpleNamespace(mid_point=lambda: SimpleNamespace(x=801, y=24))

        def click_input(self):
            clicks.append(self.title)
            reads.clear()

    top, nested, entry = Item("Plugins"), Item("Plug-in"), Item(ui.PLUGIN_TITLE)
    automation = ui.UIAutomation.__new__(ui.UIAutomation)

    def menu_items(window):
        reads.append(1)
        late = len(reads) > 3  # nothing new in the first reads after each click
        if clicks == ["Plugins"] and late:
            return [top, nested]
        if clicks == ["Plugins", "Plug-in"] and late:
            return [top, nested, entry]
        return [top]

    window = SimpleNamespace(handle=1)
    win32 = SimpleNamespace(
        WindowFromPoint=lambda point: 20,
        GetAncestor=lambda handle, flag: 2 if covered else 1,
        GetWindowText=lambda handle: "Library",
    )
    monkeypatch.setattr(ui, "win32gui", win32)
    automation._main_window = lambda: window
    automation._menu_items = menu_items
    automation._safe_text = lambda item: item.title
    monkeypatch.setattr(ui, "focus_window", lambda window: None)
    if covered:
        with pytest.raises(LookupError, match="covered by the window 'Library'"):
            automation._locate_dispatcher()
        assert clicks == []
        return
    assert automation._locate_dispatcher() is entry
    assert clicks == ["Plugins", "Plug-in"]


def test_drape_runs_without_an_adapter_and_never_claims_convergence():
    from md_draft import MD

    md = MD(None, 1)

    async def submit_job(name, arguments, confirm):
        return arguments["steps"]

    async def await_job(ack, timeout):
        return {"result": {"completed_steps": ack}}

    md.submit_job, md.await_job = submit_job, await_job
    report = asyncio.run(md.drape(20, quiet=True))
    assert report["completed_steps"] == 20
    assert report["converged"] is None and report["quality_state"] == "unknown"
    with pytest.raises(RuntimeError, match="ADAPTER_REQUIRED"):
        asyncio.run(md.drape(20, require_convergence=True))


def test_refine_runs_without_an_adapter(capsys):
    from md_draft import refine

    drapes = []

    class Fake:
        async def batch(self, batch):
            return {"pd0": 20.0}

        async def drape(self, steps, quiet=False):
            drapes.append(steps)

    asyncio.run(refine(Fake(), [0], schedule=((15, 40), (10, 30))))
    assert drapes == [40, 30]
