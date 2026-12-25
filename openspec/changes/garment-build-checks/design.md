# Design

## Context

Observed on MD 2026.1.237 with one custom avatar (`marvd-measured.md` section 11):
- After reopening, MD renumbers fabrics and internal lines. Renumbering of patterns has not been measured.
- A requested distance of 200 fell back to the plate default; 100 worked.
- X ran toward the wearer's right on `Body_Front_Center_2`, against the rule in `body_azimuth`, which was measured on the Mia avatar.
- `md_simulation_run` reports steps completed; nothing supplies a convergence measure.

## Goals / Non-Goals

**Goals:** report facts a script can act on, using reads that already exist.

**Non-Goals:** a new MCP tool; changing `body_azimuth` for the avatar it was measured on.

## Decisions

- **All in `md_draft.py`,** reading `list_patterns`, `list_fabrics`, `GetArrangementOfPattern` and `pattern_bounds_3d`.
- **Report a mismatch, do not raise.** `place()` has already changed the scene, so an exception would leave half a build. Moving the piece automatically was rejected too.
- **Judge the side against the avatar's measured centre,** not against zero.
- **Movement comes from OBJ exports of the garment** before and after a chunk (median 0.8 s each in the 25 December log). `GetClothPositions` fills a list the caller passes and returns nothing, so it does not fit the request protocol as it stands. Because of the cost, the measure is optional.

## Risks / Trade-offs

- [`GetArrangementOfPattern` may return the requested distance even when MD ignored it] → the 3D position is reported too, and the live bead records which one shows the fallback.
- [The temporary piece changes the open project] → only on request, before the garment is built, and removed on every exit path.
