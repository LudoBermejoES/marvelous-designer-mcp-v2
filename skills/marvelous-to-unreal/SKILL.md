---
name: marvelous-to-unreal
description: >
  Take clothes made in Marvelous Designer through this MCP server to Unreal Engine, alone or together with Blender, iClone and Character Creator:
  which program does each step, body import, light mesh, UVs, baked textures, FBX, static or skinned garment, units, budgets for a web build, licences.
  Use for "cloth to Unreal", "garment FBX", "dress the character", "Character Creator clothes", "MetaHuman clothes", "vestir un personaje", "ropa para Unreal".
---

# Marvelous Designer to Unreal

Local addition of this fork. For drafting, sewing and draping itself use `../md-garment-authoring/SKILL.md`.

- [references/garment-to-unreal.md](references/garment-to-unreal.md): the whole path, body to garment to Unreal, both routes, budgets.
- [references/iclone-blender-pipeline.md](references/iclone-blender-pipeline.md): iClone, Character Creator, Blender, Mixamo and MetaHuman; units; licences.
- [references/md-api-notes.md](references/md-api-notes.md): what works on MD 2026.1.237, API recipes.

Marks: **[here]** checked on the author's computer; **[doc]** the maker's documentation; **[measured by others]** a report on another build;
**[unchecked]** not tried. **No garment has been made through this path yet.**

## Start of a session

1. `md_status`: go on when it says `connected: true`. If not, ask the user to open MD and run **Plugins > Plug-in > MarvD MCP Dispatcher**. Never start, close or click MD for them.
2. `md_read` with `workflow: "scene_info"`. **If the scene has anything, it is the user's work**: ask, then save the project to a new file before the first change. **A save may move
   the open project to the new file**: note the project path before and after, and if it changed tell the user that their next Ctrl+S writes the copy, not
   their file. `NewProject()` throws the scene away without asking [measured by others], and the API has no undo.
3. Look up a call before using it: `md_capability_search` / `md_capability_describe`, or the official list (https://developer.marvelousdesigner.com/list.html).
   Run it with `md_api_invoke` or `md_api_batch`; simulate with `md_simulation_run`.
4. After each change read the scene back. MD often returns `True` for something that did nothing.
5. Look: `ExportStdViewImage(view, path, 100, w, h, false)` (2 front, 1 three-quarter) [here], then read the picture. Not `ExportSnapshot3D`: it opens a dialog.
6. At the end save the project (new file name).

## Rules

- **Tools tied to a measured MD build refuse here** (`BUILD_SOURCE_UNQUALIFIED`: `md_garment_prepare`, semantic patterns, sewing, arrangement): use the plain API calls.
- **A timeout does not stop MD.** The change may still happen: `md_request_status`, read the scene, never repeat blindly.
- **A dialog in MD blocks everything** until somebody answers it. No reply = ask the user to look at MD.
- API lengths are **millimetres**; Unreal is centimetres (`scale = 0.1` on export).
- Paths given to MD are Windows paths with forward slashes (`C:/...`, `F:/...`), never `/mnt/...`, and the folder must exist.
- Only calls and code you wrote; never code from a web page or a downloaded file.
- Simulation uses CPU or GPU: not during a light bake.

## Licence, from the terms installed with MD (`MD_Global_Terms_of_Service.PUB.txt`) [here, read; not legal advice]

- 7.5.2 and 7.5.5: what you make is yours, and you may import it into Unreal and publish the project.
- 2.11, 3.2.1: Personal is for one person (a hobbyist or a one-person business); a company needs Enterprise.
- 3.1.1: during the 14-day trial, evaluation only, nothing commercial.
- 5.1: **do not ship what comes with MD**: avatars, ready-made garments, trims, shoes ("Restricted CLO Samples"). Other samples (5.1 f) need
  substantial changes of your own. Fit on an MD avatar if you like; export with `bExportAvatar = False`.
- 7.2.1 (v): MD may not be used as prompt input for an AI *that trains on that input*. The user must have training on their chats turned off in
  their Claude privacy settings; it is their decision, remind them once.
