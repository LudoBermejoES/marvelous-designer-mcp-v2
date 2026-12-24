# From a body to a garment in Unreal

Nothing here has been run end to end yet. Marks: see `SKILL.md`. MD's support pages refuse automatic readers: those marked **(search only)** were seen
through search results, so open them with the user before relying on a detail.

## 1. Choose the route

| | A. Posed static | B. On an animated character |
|---|---|---|
| For | armour on a stand, a coat on a hanger, a folded robe, a dressed figure that never moves | anyone who walks or idles |
| Body | mannequin, hanger or figure **in its final pose** | the character's own mesh in its **bind pose** (T or A) |
| Ends as | a static mesh with baked light | a skeletal mesh on the character's skeleton |
| Web | the normal case for scenery: costs like furniture | one more skinned mesh per garment |

Take A whenever the wearer does not move. Look for a ready-made model first: MD is for what nobody sells.

## 2. The body

- Export **only the skin mesh**, no props, hair or old clothes, metres or centimetres known, feet at 0. The body used in MD, the one in Unreal and the
  one weights are copied from must be the same mesh in the same pose.
- From **Unreal**: export the skeletal mesh as FBX (bind pose). From **Blender**: OBJ or FBX with transforms applied; FBX settings in
  `iclone-blender-pipeline.md` 6. **Mixamo**: "FBX with skin", T-pose; its files carry a 0.01 scale on the armature. **iClone / Character Creator,
  Blender, MetaHuman, and cloth simulated for a film**: `iclone-blender-pipeline.md`. All [unchecked] with MD.
- **OBJ is the safe first choice** for a still body: no bones, no hidden scale. FBX or Alembic when the body moves: MD can take joint animation
  and cached animation (`bCreateAvatarJointAnimation`, `bCreateAvatarCacheAnimation`) [doc: https://developer.marvelousdesigner.com/optiontype.html].
- MD works in mm: file in cm -> `scale = 10`, in m -> `1000`. A person must measure 1600-1900 mm. A wrong scale can look like an empty scene.
- **Arrangement points** (where pieces wrap round the body) can be generated on import, but the body must be in T or A pose
  [doc, search only: https://support.marvelousdesigner.com/hc/en-us/articles/47358223288601-3D-File-OBJ-Import-Export]. Check `GetArrangementList()`. Empty: the user
  places the pieces by hand in the 3D window, or fits on an MD avatar of similar size first.
- For a pose that hides the armpits, dress in A pose and then move the body to the final pose while simulating.
- Leave the skin offset (3 mm in the documentation's example) while simulating: it is what keeps cloth out of the body later.

## 3. Draft, sew, drape

1. Draw half, mirror it. Few pieces. Corners where seams start and stop; at least four spline points on a curve that must match another.
2. Sew, then compare lengths: a big difference between two sewn edges makes gathers, wanted or not.
3. Arrange round the body, never crossing it. Fabric preset nearest to the real cloth: it sets the physics as well as the look.
4. **Particle distance 20 mm** to fit, then **10 to 5 mm** for the final folds. Simulate 100-300 steps, look front, back and side, repeat. Several hundred
   steps settle it [measured by others].
5. Coats over shirts: `SetPatternLayer(piece, 1)` while draping, back to 0 at the end and a few hundred steps more, or the pieces stay proud of the garment
   [measured by others].
6. Stiff things (collars, leather, padding): solidify or a stiffer fabric. **Rigid armour plates are not cloth**: model them, use MD for what is under them.
7. The user has the last word on the look: send pictures early.

`save_project` before the light version: from here on the garment exists twice, **detailed** (folds) and **light** (game).

## 4. The light mesh

Triangles, estimated from geometry (equilateral triangles; not measured in MD): `cloth area / (0.43 x distance^2)`, one layer.

| Particle distance | per m2 of cloth | a 3 m2 coat |
|---|---|---|
| 5 mm | 92,000 | 280,000 |
| 10 mm | 23,000 | 69,000 |
| 15 mm | 10,300 | 31,000 |
| 20 mm | 5,800 | 17,000 |
| 30 mm | 2,600 | 7,700 |

Three ways, simplest first:

1. **Bigger particle distance** (15-30 mm) and simulate a little: what the maker's own "Game-Ready Export" example does (15 mm). Folds soften. Enough for most.
2. **Retopology inside MD**: right click a piece in the 3D window, "Remeshing to Retopology", with a polygon count; also Quad mesh
   [doc, search only: https://support.marvelousdesigner.com/hc/en-us/articles/47358257345305-Does-Marvelous-Designer-support-the-quad-mesh]. By hand: the API list has no
   retopology call, only `SetMeshType(piece, "Quad")`.
3. **Outside**: export the detailed one and decimate in Blender (when the user allows it), then bake the detail.

**Thickness.** `bThin = True` is one layer: half the triangles, and Unreal needs a two-sided material. `bThin = False` makes both faces and the edge. Thin for
long hidden cloth; thick where the edge shows close up (collar, open coat). Welded pieces (`weldType`) avoid cracks when the garment is skinned.

**Budgets** (a starting proposal for a browser game): props 1-12 k triangles, statues 30 k. So a hanging coat 8-12 k, a whole dressed
figure 30 k at most, one or two materials. Draws cost more than triangles in the browser: merge pieces.

## 5. UVs and textures

- `UVPacking` puts all pieces in one square; `BakeUVTexture` paints the fabrics, prints and stitches into one texture set.
- Those maps are the *fabric's* detail. For the **folds** of the detailed version on the light one, bake high to low: in Blender, or Unreal's Modeling Mode
  "Bake Textures" [unchecked]. Try without: at 15 mm the folds are real geometry.
- Sizes the web keeps (UE 5.9 `Platforms/Wasm/Config/WasmDeviceProfiles.ini` [here]): World colour 1024, normal and masks 512; Character colour 2048, normal and
  masks 512. Baking at 2048 is enough; more is thrown away.
- Lightmaps (route A) need a UV channel with no overlaps: the packed one serves, or generate one in Unreal.
- Normal map looks inside out: flip green (OpenGL against DirectX) in Unreal's texture settings.

## 6. Export

Taken from the maker's "Game-Ready Export" [doc: https://developer.marvelousdesigner.com/scenario.html], not run here:

```python
import os, utility_api, export_api, ApiTypes
out = "C:/path/to/project/coat"   # must exist; inside MARVD_MCP_TRUSTED_ROOTS
utility_api.UVPacking(True, False, True, 0.005, 2, [0, 90])
o = ApiTypes.ImportExportOption()
o.bExportGarment = True; o.bExportAvatar = False; o.bIncludeAvatarShape = False   # never ship an MD avatar
o.bSingleObject = True; o.bThin = False; o.bSaveInZip = False
o.bClothUnifiedUVCoordinates = True; o.unifiedTextureSize = 2048
o.bUnifiedDiffuseMap = True; o.bUnifiedNormalMap = True; o.bUnifiedRoughnessMap = True
o.scale = 0.1                                                      # mm to cm
baked = utility_api.BakeUVTexture(os.path.join(out, "coat.png"), o, True)
result = dict(baked=baked, fbx=export_api.ExportFBXW(os.path.join(out, "coat.fbx"), o))
```

| Format | When |
|---|---|
| FBX | the default, both routes |
| OBJ | quick check, Blender |
| USD | Chaos Cloth in a desktop project: keeps sewing and fabric physics (`m_bExportSimulationData`) |
| Alembic | simulated animation, one mesh per frame |
| glTF | in the options, but no export call in the API list: by hand from the File menu [unchecked]. Its unit is metres |

Check the files before Unreal: they are new, not empty, the size is about a person's (150-190 cm), triangles are in budget, there is no avatar inside.

## 7A. Unreal, posed static

1. Import the FBX as a static mesh, combined. Read the bounds in cm: 10x or 100x off is the export scale; correct the export, not the actor.
2. **Nanite off** for a web or mobile build, LODs on, simple collision (or none if nobody reaches it), lightmap UV and resolution like the furniture beside it.
3. An instance of the project's material; two-sided if the garment is thin. No subsurface or cloth shading model: judge it with the web preview.
4. Stand or hanger: a separate, simple mesh. If the figure's body is hidden, delete the hidden part.
5. Bake the light, look at it with the target platform's preview, and let the user judge.

## 7B. Unreal, on a character

1. The light garment, exported in the **same pose and place** as the body's bind pose. Import as a static mesh and lay it over the character: it must match.
2. Give it the body's weights. **Transfer**: Geometry Script `TransferBoneWeightsFromMesh`, method **InpaintWeights** with `LayeredMeshSupport` for loose or thick clothes;
   `ClosestPointOnSurface` only for tight ones. Then `CreateNewSkeletalMeshAssetFromMesh` with the character's **own skeleton**. By hand: the Skeletal Mesh
   editor's skin weight tools. In Blender: Data Transfer from the body, then FBX.
3. Never automatic weights from bones for a garment when there is a body to copy from.
4. Pose test: arms up, a long step, seated. Skirts take weight from both legs and stretch: smooth between them. Look for stray arm weights on the flank.
5. In the character: second `SkeletalMeshComponent` + `SetLeaderPoseComponent(body)` (one animation, easy to change clothes; one more set of draws), or merged into the body (cheaper).
6. **Delete the skin under the clothes** (or hide it with a mask): it saves triangles and stops the body poking through. Keep 2-3 cm under the edges.
7. Rebuild the physics asset only if something needs it; bounds must cover the garment.

## 8. Movement of the cloth

| Way | Desktop | This web build |
|---|---|---|
| Skinned only | yes | **use this** |
| Extra bones for a hem or tail, animated by hand | yes | should work: ordinary skinning [unchecked] |
| Baked simulation as Alembic / Geometry Cache | yes, big files | [unchecked]; every visitor downloads every frame. Avoid |
| Morph targets | yes | CPU cost on the main thread [here]. Avoid for cloth |
| Chaos Cloth | yes, from MD's USD | **do not plan on it** |

Chaos Cloth: the `ChaosCloth` plugin is on by default and its description names no web exclusion; `ChaosClothAsset` is off by default and its editor part exists only for desktop
[here, `.uplugin` files]. Neither says it runs or what it costs in the browser. If the user ever wants it: one test garment, one web build, measured, before promising anything.

For a **desktop** project, MD publishes a USD route to MetaHuman: import USD, make a cloth asset, wire a Dataflow (USD import, weight transfer, optional remesh), then an outfit asset; it
lists MD 2025.2 for UE 5.6 and later [doc, search only:
https://support.marvelousdesigner.com/hc/en-us/articles/52699135975705-Marvelous-Designer-to-MetaHuman-USD-Garment-Integration-Workflow]. MD 2026.1 with UE 5.9: [unchecked].
Those plugins would need `PlatformDenyList: ["Wasm"]` in a web project.

## 9. When it goes wrong

| Seen | Likely |
|---|---|
| Garment falls to the floor | pieces not arranged round the body, or no arrangement points; a seam missing |
| Garment twisted | one seam's directions wrong |
| Vibrates or explodes | pieces crossing the body or each other; particle distance too small for the layer; reset the 3D arrangement |
| Flat after `Simulate` | too few steps |
| Tiny or huge in Unreal | `scale`: MD's file unit is mm |
| Holes seen from one side | thin garment without a two-sided material |
| Body pokes through when moving | skin under the cloth not removed; weights not from the same body |
| Cracks at seams when moving | pieces not welded |
