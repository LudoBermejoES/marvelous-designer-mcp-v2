# Proposal

## Why

Some exports ask for a confirmation and are then always refused. And a recording can finish in Marvelous Designer (MD) but end as an unknown outcome, which blocks every later write.

## What Changes

- An export that can never be written is refused before a confirmation is offered.
- A trusted project on a mapped drive works. A path through a junction or link stays refused, with a message naming the real folder.
- A recording is refused up front when the remaining native-call allowance cannot cover the check that follows it.

## Capabilities

### New Capabilities
- `export-path-policy`: where direct exports may be written, and when a refusal is given.
- `animation-recording`: when a recording may start.

### Modified Capabilities

## Impact

- `path_policy.py`, `engine.py` (`api_invoke`, `_grant_output_roots`), `_ordinary_export_path` in the dispatcher, the `animation_layer_recorded` readback in `shared/api_returns.py`.
- Builds on md-ra5 (root checked before the native call) and md-pe9 (recording readback): both must be closed first.

## Non-goals

- Wider trusted roots, or following junctions.
- Releasing a stuck writer by force, or a dedicated animation tool: the 25 December review advised against both.
- Exports inside `md_api_batch`, which the dispatcher's root check does not cover today.
