"""Build the Qt binding bundle MD needs for writing, then register the plug-in.

Run by setup.ps1.
"""

import json
import os
import sysconfig
from pathlib import Path

from marvd_mcp.atomic import atomic_write_json
from marvd_mcp.bundle import install_plugin_bundle
from marvd_mcp.config import PLUGIN_TITLE, PUBLIC_PLUGIN_SETTINGS
from marvd_mcp.install import install_authoring

repo = Path(__file__).resolve().parent.parent
qt = repo / ".local" / "qt-bundle"
state = qt / "state" / "v3"
# The sidecar is only a by-product here; an old one would block a rebuild after `git pull`.
(qt / "side" / "bridge-v3.json").unlink(missing_ok=True)
bundle = install_plugin_bundle(
    qt / "code",
    sidecar_path=qt / "side" / "bridge-v3.json",
    state_root=state,
    artifact_roots=[qt / "artifacts"],
    secret_ref="file:" + str(state / "secret-v3.bin"),
    source_root=repo,
    qt_dependency_root=Path(sysconfig.get_path("platlib")),
    python_stable_abi_dll=Path(os.environ["MARVD_EXE"]).parent / "python3.dll",
)
done = install_authoring(
    "marvd",
    replace_existing=True,
    qt_bundle=Path(bundle["bundle_root"]),
    qt_bundle_id=bundle["bundle_id"],
)
# The installer writes the menu in Korean; MD in English calls it this.
settings = json.loads(PUBLIC_PLUGIN_SETTINGS.read_text(encoding="utf-8-sig"))
for item in settings["plugins"]:
    if item.get("m_PlugInTitle") == PLUGIN_TITLE:
        item["m_BaseMenuTreeByObjectName"] = "Plugins / Plug-in"
atomic_write_json(PUBLIC_PLUGIN_SETTINGS, settings)
print("registered; backup of the old settings:", done["backup"])
