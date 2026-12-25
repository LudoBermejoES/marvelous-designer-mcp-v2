# Proposal

## Why

The skill's staged build sews the first garment of a scene through a pattern-JSON import. In the current source nothing supplies the scene-preservation adapter that import requires, so the build stops after the pieces were already placed. Marvelous Designer's docs also say the JSON calls are deprecated since 2026.1 and always return `False`.

## What Changes

- The staged build always sews with the ordinary sewing calls unless the import route is known to be usable.
- A garment that asks for fold angles is refused before anything is placed when folds cannot be set, with the reason.
- The skill's references stop presenting pattern JSON as the normal way to sew or fold.

## Capabilities

### New Capabilities
- `garment-sewing`: how a garment's seams and folds are applied, and what happens when a route is unavailable.

### Modified Capabilities

## Impact

- `skills/md-garment-authoring/scripts/md_draft.py` (`sew_json`, `set_folds`), `scripts/stage.py`, SKILL.md and the references that describe the JSON route.
- Slower but working: on MD 2026.1.219, 56 seams took 16.6 s with ordinary calls against 4.2-5.5 s with JSON.

## Non-goals

- Building the missing preservation adapter.
- Moving folds to the CPX format: its feasibility is a separate investigation.
- Server code that reads pattern JSON for other purposes.
