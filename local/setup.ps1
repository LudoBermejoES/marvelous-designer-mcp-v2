# One command for this computer: Python, libraries, Qt bindings, plug-in registration. Run it again after every `git pull`.
# Everything heavy goes to .local/ (not in git). Codex's own configuration is never touched.
param([string]$MdExe = 'C:\Marvelous Designer Personal\MarvelousDesigner_Personal.exe', [string]$BasePython = 'python')
$repo = Split-Path $PSScriptRoot; $l = "$repo\.local"
New-Item -ItemType Directory -Force "$l\codex-unused" | Out-Null
$env:UV_CACHE_DIR = "$l\cache"; $env:UV_PYTHON_INSTALL_DIR = "$l\python"; $env:UV_PYTHON_PREFERENCE = 'only-managed'
$env:UV_PYTHON_INSTALL_REGISTRY = '0'; $env:UV_PYTHON_INSTALL_BIN = '0'; $env:UV_LINK_MODE = 'copy'
$env:CODEX_HOME = "$l\codex-unused"; $env:PYTHONUTF8 = '1'; $env:MARVD_EXE = $MdExe
if (!(Test-Path "$l\uv.exe")) {
  & $BasePython -m venv "$l\tool"; & "$l\tool\Scripts\python.exe" -m pip install -q --disable-pip-version-check uv
  Copy-Item "$l\tool\Scripts\uv.exe" "$l\uv.exe"
}
Set-Location $repo
& "$l\uv.exe" sync --locked --extra dev --extra qt --python 3.11 2>&1 | % { "$_" }
if ($LASTEXITCODE) { exit 1 }
& "$repo\.venv\Scripts\python.exe" "$PSScriptRoot\register.py" 2>&1 | % { "$_" }
exit $LASTEXITCODE
