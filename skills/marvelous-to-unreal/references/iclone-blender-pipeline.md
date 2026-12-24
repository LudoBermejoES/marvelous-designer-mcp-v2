# Marvelous Designer with iClone, Character Creator, Blender and Unreal

Read 2026-12-24; **no step here has been run with a garment**. `garment-to-unreal.md` covers MD to Unreal; this file only adds the other programs.

Marks: **[doc: key]** the maker's page; **[others: key]** somebody's report; **[here]** measured or read on the computer these notes come from (a file named after it is local, not part of this guide);
**[guide]** MarvD's `skills/md-garment-authoring/references/pipeline-anime-vrchat.md`, which cites MD support articles we did not open (that site refuses automatic readers);
**[search only]** seen in search results; **[unchecked]** our inference or untried. Keys: last section.

Versions behind [here]: iClone 8.77, **Character Creator 4.75 (not CC5)**, Unreal 5.9, MD 2026.1 Personal. "The web" is UE 5.9's WebAssembly/WebGPU build, which uses the
mobile renderer. Skills named in backticks are local ones; what matters from them is said here.

## 1. Which route

| | Static garment on a mannequin | Skinned, for the web | Film with simulated cloth |
|---|---|---|---|
| Route | posed body -> MD -> static mesh | bind-pose body -> MD -> weights -> the character's skeleton | final Unreal animation -> MD -> Alembic -> Geometry Cache |
| Body into MD | Blender or Unreal: OBJ in the final pose | Blender or Unreal: the character's mesh in bind pose | Unreal: FBX with mesh and motion |
| Cloth | MD | MD, then a light mesh | MD, recorded on the timeline |
| Blender | optional: retopology, fold bake | weights, checks (or Unreal's Geometry Script) | optional: lead-in pose, removing hands |
| iClone / CC | not needed | **not needed**; motion only | not needed; motion only |
| Agent, over MCP | MD API calls (import, sew, drape, export); Unreal import | the same, plus Unreal's weight transfer | MD import and `RunAnimationRecording`; Unreal import and Sequencer |
| User | starts the MarvD plug-in, answers dialogs, judges the look | the same; allows Blender or uses Unreal | the same; checks timeline and fps in MD |
| Not proven here | sewing, simulation, avatar import and FBX over MarvD (`md-api-notes.md`) | the same, and the weights | all of it |

**Why CC is left out**: it is another skeleton, another weight transfer and another licence between the garment and a character that already has a skeleton. Use CC only
to dress a *CC* character, or to keep the garment as a reusable `.ccCloth`.

**A character that is one mesh, already dressed** (common with generated or Mixamo characters): an MD garment can only go *over* it; to replace its clothes there must first be a
separate body.

## 2. Units and axes

MD works in millimetres, Y up.

| Step | Setting | Mark |
|---|---|---|
| cm body (CC, Unreal) -> MD, dialog | Scale **cm (DAZ Studio)** | [doc: SWEATER] for MetaHuman; [others: TINY] for CC |
| cm body -> MD, API | `scale = 10.0` | [unchecked]; FBX states its unit, so measure the height |
| CC's OBJ | cm, Y up | [others: V24] |
| MD -> Unreal or CC, FBX | `scale = 0.1` (values in cm) | [unchecked]; MD's FBX header says cm even when values are mm, so scale 1.0 is 10x too big in Blender [others: `api-reference.md` beside the [guide] file, its author's measurement] |
| MD -> Blender, OBJ | `scale = 0.001` (metres); import Forward -Z, Up Y | scale: same file; axes [doc: B-OBJ] |
| Alembic -> MD, API | `aUnit`; axes in `axisX/Y/Z`; always 30 fps | [doc: MD-LIST, MD-OPT] |
| MD -> Unreal, Alembic | **sources disagree**: Maya preset [others: V25], 3ds Max [others: ART] | test one frame |

After every hop, measure the height. OBJ stores no unit.

## 3. Character Creator / iClone to MD

1. **Still body**: set the pose, `File > Export > OBJ > Character with Current Pose` [others: V24]. The same pose must be set again when the garment comes back: with
   cloth this close, a slightly different A pose already fails to fit [others: MISFIT].
2. **Moving body**: `File > Export > FBX > Clothed Character`, mesh with motion. **Leave Delete Hidden Mesh off** when the export is for making clothes [doc: CC-FBX].
   iClone's preset for MD: one report used the Blender one [others: V25].
3. **Into MD**: object type Avatar; arrangement points and fitting suit are made only in A or T pose [guide].
   API: `ImportObjectType = 0`, `bAddArrangementPoints`, `bAutoCreateFittingSuit`, `bCreateAvatarJointAnimation` [doc: MD-OPT].
4. **Hair, eyes, mouth, hands**: remove what does not touch cloth: long hair spoils the arrangement points [guide]; hands and feet catch the cloth and eyes and mouth
   may stay still [others: V25]. Shoes stay if the hem touches them.
5. **MD's IK mapping** recognises CC, Mixamo, Daz and MetaHuman joint names [guide].

**A or T pose?** A gives better shoulders and sleeves [guide]. In CC, sleeves made in A pose stretched at the armpit [others: ARMPIT]. For a skinned garment the character's own bind
pose wins; if that is T, drape in A and move the avatar to T while simulating.

## 4. MD to Character Creator (only for CC characters)

| Step | CC4 (installed) | CC5.2 (Reallusion's current guide) |
|---|---|---|
| Import | `Create > Accessory`, OBJ or FBX [doc: CC-CLOTH] | the same, or `File > Import` as a prop, then Modify > Attach > **Pick Parent** [doc: W-IMPORT] |
| If it lands displaced | Attach to **RL_BoneRoot**, Align **Position and Rotation**; or import as a prop [others: V24] | prop route |
| Weights | `Modify > Transfer Skin Weights` [doc: CC-CLOTH] | nine templates [doc: W-TEMPL]; tight clothes: `Remove > Restore Bind Pose` first [doc: W-WEIGHT] |
| Redo in bind pose | [unchecked] | **Convert to Accessory** with **Bake Current Shape**, transfer again [doc: W-WEIGHT] |
| Poke-through | `Modify > Conform`: Iteration, Subdivision Level, Margin, **Calculate Collision** [doc: CC-CONF] | collision per garment in Cloth Layer Settings [doc: W-TYPE] |
| Hide the body | Cloth Layer Settings > **Auto Hide Mesh** (keeps the garment's shape; conforming changes it) [doc: CC-HIDE] | **Hide Body Mesh Tool** [doc: W-HIDE] |
| Layers | a number: higher covers lower, one garment per number [doc: CC-LAYER] | eight Cloth Types [doc: W-TYPE] |
| Check | pose it by hand [doc: CC-CLOTH] | `Motion > (Calibration) Body Rig > Full Body` [doc: W-TEST] |

- **UVs**: pack the garment into 0-1 in MD. CC's UDIM export is for its body [doc: CC-UDIM]; UDIM for cloth is an open request [others: UDIM].
- **Edges and layers**: soft-cloth areas must be one-sided; collars, hems and cuffs need some thickness [doc: W-GUIDE].
- **Soft cloth in iClone/CC**: garment > Modify > Physics > **Activate Physics**, one weight map per material: black fixed, white free [doc: CC-SOFT, CC-WMAP]. It collides with the
  character's **collision shapes**, not the mesh (Modify > Attribute > Collision Shape) [doc: IC-SHAPE].
- **FBX does not carry soft-cloth motion**: export Alembic [doc: IC-ABC].
- **MD simulation into iClone**: load the garment FBX as a prop, then the `.abc` onto it. MD's time step must be 0.016666 for 60 fps [doc: IC-CLOTH].

## 5. CC / iClone to Unreal

| Way | State |
|---|---|
| Auto Setup + Live Link | 2.03 lists UE 5.6-5.8, **not 5.9** [doc: AUTO]. Not tried |
| Motion as FBX | **proven here**, animation only, onto the character's skeleton. The import drops the motion above `root`: read it from the FBX in Blender's Python and write it back on the root track in Unreal [here] |
| CC's mesh as FBX | imported directly it **tears on every clip**: CC writes its current pose as the reference pose. Rebuild the bind pose in Blender's Python first, then compare the two meshes vertex by vertex [here] |

On the web survive: mesh, UVs, bone weights, plain texture maps and body motion [unchecked for CC content]. Do not count on soft cloth, Live Link or CC's skin and hair shaders: rebuild the
materials from the project's own [unchecked]. CC faces bring many morphs; morphs cost CPU on the web [here].

## 6. Blender (from reading only; ask before driving somebody's Blender)

| | bpy 4.3 (headless venv) | live 5.3 |
|---|---|---|
| OBJ | `wm.obj_import(global_scale, forward_axis, up_axis)` | the same |
| FBX in | `import_scene.fbx`; `wm.fbx_import` does not exist | `wm.fbx_import` |
| Alembic in | `wm.alembic_import(scale)`, no axis setting | the same |
| Remesh | `object.quadriflow_remesh(target_faces)` | the same |

[doc: B-API43, B-API]. FBX export for Unreal that works with our characters [here]: armature object named `Armature`, `apply_scale_options='FBX_SCALE_NONE'`,
`mesh_smooth_type='FACE'`, modifiers not applied by the exporter.

1. **Export from MD** twice, garment in the same place: detailed (for the bake) and light (thin, one object, 0-1 UVs).
2. **Lighter mesh**, least work first: bigger particle distance or quads in MD; Decimate (keeps UVs roughly); Quadriflow (all quads, **new UVs needed**);
   flat-pattern retopology carried to the draped shape with Surface Deform (keeps MD's UVs, most work) [guide]. Skip voxel Remesh: it wants thickness [doc: B-REM].
   Shrinkwrap only to settle a finished retopology on the detailed mesh; for *fitting* it makes bumps [guide].
3. **Join seams** by distance after retopology, then recalculate normals. Do every topology change **before** weights.
4. **Thickness** where an edge shows: Solidify, applied before the weights.
5. **Weights**: Data Transfer from the body, Vertex Groups, **Nearest Face Interpolated**, all layers, by name. **Generate Data Layers** is not automatic [doc: B-DT]. In Python the
   defaults are wrong for this (`vert_mapping='NEAREST'`, only the `ACTIVE` layer) [doc: B-API]: set `POLYINTERP_NEAREST`, `layers_select_src='ALL'`, `layers_select_dst='NAME'`.
   Then limit to 4, normalise. The `blender-clothing` skill of the `blender-agent-skills` plugin has a script that does this and counts poke-through.
6. **Loose clothes** (skirt, coat): nearest-surface weights grab the wrong leg or arm. Use inpainting: Unreal's `InpaintWeights` (`ue-skin-weights`, nothing to install), or
   the Robust Weight Transfer add-on [others: RWT] (an install: ask).
7. **Bake folds**: Cycles, Normal, selected to active, detailed onto light, small cage extrusion. Needs UVs and an active image node [doc: B-BAKE]. Flip green for Unreal.
8. **Checks**: height; triangles; one skeleton with scale 1; no vertex without weight; at most 4 influences; arms up, long step, seated.

## 7. Other bodies

| Body | Into MD | Back | Licence |
|---|---|---|---|
| Mixamo | FBX with skin, T pose, armature scale 0.01: measure [unchecked] | weights from the same mesh; bone names exactly the character's own (with or without the `mixamorig` prefix: check) | characters free for personal and commercial projects [doc: MIXAMO] |
| MetaHuman | `File > Import > DNA` [search only: MD article 51752244831897], no call for it in the API list [doc: MD-LIST]; or FBX, cm (DAZ Studio) [doc: SWEATER] | desktop: USD -> cloth asset -> outfit (`garment-to-unreal.md` 8); web: a skinned mesh | any engine or creative program; not for training AI [doc: MH] |
| Manny / Quinn | FBX from the Skeletal Mesh editor, cm [unchecked] | same skeleton [unchecked] | Epic content, Unreal terms [unchecked] |

MD's own page pairs MD 2025.2 with UE 5.6 and later and rules out UE 5.5 [search only: MD article 52699135975705]; 2026.1 with 5.9 is [unchecked].

## 8. Film with simulated cloth, step by step

1. Finish the animation **in Unreal first**. Simulating on iClone's own FBX risks an offset: that motion above `root` was 2-7 cm plus a turn, and the hand missed by
   5.5-9.6 cm until it was put back [here]. The effect on cloth is our inference.
2. Give it a lead-in: A or T pose, blend to the first frame, let the cloth settle [others: V25, ART]. Cut it in Sequencer. If Sequencer moves the *actor*, that travel is
   not in the FBX: the cloth will not feel it, and the Geometry Cache must follow the same actor transform [unchecked].
3. Export the sequence from Unreal as FBX **with the preview mesh** [others: ART].
4. MD: import with joint animation, set the fps and total length by hand [others: V25]. One frame rate from start to end.
5. Record (`SetStartAnimationFrame`, `SetEndAnimationFrame`, `RunAnimationRecording` [doc: MD-LIST]); tack what slides. Export Alembic, no avatar.
6. Unreal: Alembic as **Geometry Cache**, beside the character in Sequencer, same start frame. Poke-through on every frame = the tracks are half a frame apart, or skin
   offset is too small [others: V25]. As a skeletal mesh Alembic is smaller but the vertex count must not change [doc: UE-ABC].

On the web, no: GeometryCache's runtime module has no platform list in UE 5.9 [here: `GeometryCache.uplugin`], so nothing excludes the browser, but nobody has shown it works, and
every frame is downloaded.

## 9. What an agent can do in iClone and CC

Reallusion publishes a Python API for iClone; no official MCP was found. We use a fork of the community server `mc-iclone8-mcp`, with its plug-in changed for CC4. It runs in **both**: iClone on port 8766, **CC4 on 8767**, same Python surface
[here]. CC5: community scripts exist; the fork in CC5 is [unchecked].

| Step | Tool | State [here] |
|---|---|---|
| Export the body | `export_fbx`, `export_obj` | FBX proven; OBJ pose [unchecked] |
| Import a garment | `load_accessory_with_skin_weights` | failed with a test box |
| | `load_clothes_from_fbx` | never tested with real clothes |
| Transfer weights | `accessory_operation`, `set_cloth` | iClone refused every template name; CC4 [unchecked]. **The user clicks it** |
| Conform, cloth type | `set_cloth` | [unchecked] with an MD garment |
| Soft cloth | `set_physics`, `physics_weight_map` | tools exist |
| MD's `.abc` | `load_alembic` | experimental |
| Hide body mesh, collision shapes | none found | the user clicks |

## 10. Licences: the person who ships decides (not legal advice)

- **Two licences now**: Standard and Enterprise in the Content EULA of 2026-11-01 [doc: EULA]. The policy page's table agrees, but its FAQ still asks for an "Extended" licence for CC
  components in games [doc: POLICY]. The dated EULA should govern.
- **Exporting** Reallusion content to FBX or OBJ needs the Standard licence (1.13); iContent-only items may not leave their programs. With Standard, export
  to any other program is allowed [doc: POLICY]; MD is not named.
- **Web build**: 6.3 forbids any delivery from which visitors can extract meshes, textures, clothing or skeletons. A browser game's files are downloadable, so shipping a CC body,
  ccCloth or CC hair there is a real question. Films (image, video) are allowed (2.1 A).
- **A garment the user makes in MD** over a CC body, shipped without that body, does not look like Reallusion content [unchecked: our reading]. A garment refitted from a ccCloth is.
- **SkinGen** is not named in the EULA text: [unchecked]; ask Reallusion before shipping SkinGen skin on the web.
- **AI**: Reallusion content and MetaHumans may not train AI [doc: EULA, MH]; MD has a similar clause (`SKILL.md`).

## Sources

| Key | Page |
|---|---|
| V24, V25 | versluis.com `/2024/09/how-to-import-clothing-from-marvelous-designer-to-character-creator/`, `/2025/06/alembic-workflow-from-iclone-to-md-to-ue-via-blender/` |
| ART | https://artofmaking.substack.com/p/bringing-a-marvelous-designer-cloth |
| TINY, MISFIT | https://forum.reallusion.com/PrintTopic464095.aspx , `PrintTopic552476.aspx` |
| ARMPIT | https://forum.reallusion.com/516905/Shitty-results-when-importing-Marvelous-Designer-cloth-to-CC4 |
| UDIM | https://www.reallusion.com/FeedBackTracker/Issue/Missing-UDIM-Support-for-cloth-and-accessory |
| CC-CLOTH, -CONF, -HIDE, -LAYER | https://manual.reallusion.com/Character-Creator-4/Content/ENU/4.0/08_Cloth/ + `Creating_Custom_Clothes_OBJ`, `Conforming_Clothing`, `Automatically_Hiding_Inner_Meshes`, `Assigning_Layer_for_Compatibility` (`.htm`) |
| CC-FBX, CC-UDIM | same manual: `4.1/17-Export/Export-FBX.htm`, `4.0/17_Export/Using-UDIM-for-Exporting-Character.htm` |
| CC-SOFT, CC-WMAP | same manual, `4.0/20-Physics/`: `Soft_Cloth_for_Characters.htm`, `Setting_Soft_Weight_with_WeightMap.htm` |
| IC-SHAPE, IC-ABC, IC-CLOTH | https://manual.reallusion.com/iClone-8/Content/ENU/8.0/ + `57-Physics/Physics_Settings_for_Characters.htm`, `84-Alembic/What_is_Alembic.htm`, `84-Alembic/The-Concept-of-Creating-Soft-Cloth-Animation.htm` |
| W-* | https://wiki.reallusion.com/Content_Dev: + `CC_Clothing_Model_Import`, `_Skin_Weight_Templates`, `_Skin_Weight_Transfer`, `_Type_and_Collision_Settings`, `_Hide_Body_Mesh`, `_Skin_Weight_Testing`; W-GUIDE `CC_Garment_Creation_Guide` |
| AUTO | https://www.reallusion.com/auto-setup/unreal-engine/download.html |
| EULA, POLICY | https://www.reallusion.com/Content/EULA/EULA.htm , https://www.reallusion.com/license/content.html |
| MD-LIST, MD-OPT | https://developer.marvelousdesigner.com/list.html , `/optiontype.html` |
| B-OBJ, -DT, -REM, -BAKE | https://docs.blender.org/manual/en/latest/ : `files/import_export/obj`, `modeling/modifiers/modify/data_transfer`, `modeling/modifiers/generate/remesh`, `render/cycles/baking` |
| B-API43, B-API | https://docs.blender.org/api/4.3/ , `/api/current/` : `bpy.ops.wm`, `.import_scene`, `.object` |
| RWT | https://github.com/sentfromspacevr/robust-weight-transfer |
| SWEATER | https://dev.epicgames.com/documentation/en-us/uefn/making-a-sweater-with-marvelous-designer-in-unreal-editor-for-fortnite |
| UE-ABC | https://dev.epicgames.com/documentation/en-us/unreal-engine/alembic-file-importer-in-unreal-engine |
| MH, MIXAMO | https://www.metahuman.com/license , https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html |
