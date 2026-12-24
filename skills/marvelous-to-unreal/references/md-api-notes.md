# Notes for MD 2026.1.237 Personal and API recipes

Marks: see `../SKILL.md`.

- MarvD is measured on MD 2026.1.263. On 2026.1.237 the features tied to a measured build (`md_garment_prepare`, semantic patterns, sewing, arrangement)
  answer `BUILD_SOURCE_UNQUALIFIED`; the plain functions work through `md_api_invoke` / `md_api_batch` [here].
- Writing needs the Qt binding bundle (`local/setup.ps1` builds it). Without it: `UI_INPUT_EPOCH_UNAVAILABLE` [here].
- `md_visual_capture` multi_view answers `IMAGE_ARTIFACT_MISSING` on this build; `ExportStdViewImage(view, path, 100, w, h, false)` works [here].
- Files are written without a confirmation only inside `MARVD_MCP_TRUSTED_ROOTS`.

## Recipes for MD's Python API

Written as Python; with MarvD each call goes through `md_api_invoke` or `md_api_batch` (`module`, `function`, `args`). Signatures [doc: https://developer.marvelousdesigner.com/list.html]; not run here [unchecked].

Draft and sew two panels:

```python
import json, pattern_api as p
# (x mm, y mm, type): 0 corner, 2 spline. The outline closes itself: do not repeat the first point.
front = p.CreatePatternWithPoints([(0, 0, 0), (500, 0, 0), (500, 700, 0), (0, 700, 0)])
back = p.CreatePatternWithPoints([(700, 0, 0), (1200, 0, 0), (1200, 700, 0), (700, 700, 0)])
p.SetPatternPieceName(front, "front"); p.SetPatternPieceName(back, "back")
before = p.GetSeamlinePairGroupCount()
edges = {i: json.loads(p.GetPatternLineInfo(i))["lines"] for i in (front, back)}   # find the side edges here first
ok = p.AddSeamlinePairGroup(front, 1, back, 3, True, False)
result = dict(ok=ok, seams=p.GetSeamlinePairGroupCount() - before, edges=edges)
```

- A line runs from one corner to the next; spline points between them belong to it. Any place that sews to two different edges must be a corner.
- `True, False` joins two panels drawn in the same turning direction; the wrong pair twists the tube. `AddSeamlinePairGroup` rejects missing edges but
  accepts a hem sewn to a neck. Compare edge lengths and look at the picture. [measured by others, same `md-conventions.md`]
- Partial seams: `AddSeamlinePairGroupPartial(...)` returns **0 for success** [doc].
- Indices change after `DeletePatternPiece`: read them again. `SymmetryPatternPiece` does not say which piece it made.

Place on the body, fabric, drape:

```python
import json, pattern_api as p, fabric_api as f, utility_api as u
points = p.GetArrangementList()                 # empty = this avatar has no arrangement points
# p.SetArrangement(front, <index in points>); p.SetArrangementOrientation(front, <degrees>)
i = f.AddFabric("C:/Users/Public/Documents/MarvelousDesigner/New Assets/Fabric/V2_Woven_Canvas_1.zfab")
assigned = [f.AssignFabricToPattern(i, n, 1) for n in range(p.GetPatternCount())]
p.SetParticleDistanceOfPatterns(20.0)           # coarse while fitting
u.Simulate(200)                                 # steps; 1 leaves it flat and still returns True
result = dict(points=points, fabrics=f.GetFabricStyleNameList(), assigned=assigned)
```

`AddFabric` returns 0 for a bad path too: check the names. Fabric files on this machine: `C:/Users/Public/Documents/MarvelousDesigner/New Assets/Fabric/*.zfab` [here].

Body from OBJ (centimetres in the file, so 10):

```python
import import_api, export_api, ApiTypes
o = ApiTypes.ImportExportOption()
o.ImportObjectType = 0          # 0 avatar, 1 trim, 2 garment
o.bAdd = True; o.scale = 10.0; o.bAutoTranslate = False
o.bAddArrangementPoints = True  # needs a T or A pose
ok = import_api.ImportOBJW("F:/path/body.obj", o)
result = dict(ok=ok, avatars=export_api.GetAvatarNameListW())
```

Always pass the options object to imports and exports: without it MD can open a dialog and the call hangs.
