# Proposal

## Why

The garments are for game characters, but no garment has yet gone from Marvelous Designer (MD) to Blender or Unreal through this repository, and nothing checks an exported file before it moves on.

## What Changes

- Prove the maker's "Game-Ready Export" recipe once on a real garment, and record what was measured.
- Then a helper that runs it: keep the detailed version, coarsen, pack UVs, bake, export FBX and OBJ.
- An offline check of the exported mesh and textures.
- An offline check of an exported Alembic animation: duration against frames and rate, vertex count, movement.

## Capabilities

### New Capabilities
- `game-export`: producing and checking a light game mesh of a garment.
- `animation-cache-check`: checking an exported Alembic file.

### Modified Capabilities

## Impact

- `skills/md-garment-authoring/scripts/` (`md_draft.py` and one Blender script beside `qa_mesh.py`), `skills/marvelous-to-unreal/references/`.
- No server change expected.

## Non-goals

- Retopology inside MD: no API was found, and the server's own route needs another MD build (separate decision).
- Rigging, skin weights and the Unreal import itself; `garment-to-unreal.md` covers them by hand.
- Driving EveryWear or LiveSync by clicks, before the plain path has been shown to fall short.
- Judging how the cloth looks.
