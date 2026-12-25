# Proposal

## Why

Three silent mistakes cost work while building the kimono of 25 December: indices that changed when a project was reopened, pieces placed on the wrong side of the body, and drapes stopped without knowing whether the cloth still moved.

## What Changes

- Helpers that find patterns and fabrics by name after a project is reopened and refuse missing or repeated names.
- After placing pieces, a report comparing where each one is with where it was asked to be.
- A way to measure, on the current avatar, which way the arrangement X value runs.
- An optional movement measure between drape chunks, labelled as a diagnostic.

## Capabilities

### New Capabilities
- `garment-rebinding`: finding a garment's parts again after a project is reopened.
- `placement-check`: comparing requested and actual placement on the body.
- `drape-diagnostics`: measuring how much the cloth still moves.

### Modified Capabilities

## Impact

- `skills/md-garment-authoring/scripts/md_draft.py`, its tests and `marvd-measured.md`. No server or plug-in change.
- The drape measure builds on md-54x, which must be closed first.

## Non-goals

- Finding internal lines again: how to recognise them is not known (separate investigation).
- Moving misplaced pieces automatically.
- Declaring a drape converged or a fit good.
