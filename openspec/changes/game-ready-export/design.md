# Design

## Context

- The recipe is the maker's "Game-Ready Export" (https://developer.marvelousdesigner.com/scenario.html): particle distance 15 mm, `Simulate(60)`, `UVPacking(True, False, True, 0.005, 2, [0, 90])`, bake, then OBJ and FBX with `bClothUnifiedUVCoordinates`, texture size 2048 and `scale` 0.1.
- It calls `BakeUVTexture`, `ExportOBJ` and `ExportFBX`. The server has no return contract for these and refuses them; it has one for `BakeUVTextureW`, `ExportOBJW` and `ExportFBXW`, which take the same arguments.
- MD's docs say `DEFAULT_WELDED` must not be used and describe `FULLY_WELDED` as merging the meshes on seam lines.
- `md_animation_cache_inspect` covers signed USD exports only.
- 24 fps simulations exported as 30 fps Alembic were fixed in MD 2026.2.153, according to https://digitalproduction.com/2026/12/16/marvelous-designer-2026-2-knots-fray-usd/. Whether 2026.1.237 has the fault is **unverified**.

## Goals / Non-Goals

**Goals:** one proven path first, then the smallest helper that repeats it.

**Non-Goals:** a new MCP tool; a retopology step; presets for every engine.

## Decisions

- **Prove before writing the helper.** The first bead is a live run by hand; the helper is blocked by it. If the run contradicts these specs, change the specs first.
- **Use the `W` functions,** not new contracts for the others.
- **Check files in Blender,** which the skill's QA scripts already use: no new Python dependency. One script, two modes (static mesh, Alembic). For Alembic it fixes the scene rate and compares seconds; that Blender exposes the stored range this way must be confirmed by the first test.
- **Ask for a weld explicitly** for garments that will be skinned; the live run records whether `FULLY_WELDED` closes the seams.

## Risks / Trade-offs

- [At 15 mm the folds may soften too much] → the live bead compares with the detailed version and records the triangle count.
- [Changing particle distance alters the open garment] → the detailed project is saved first.
