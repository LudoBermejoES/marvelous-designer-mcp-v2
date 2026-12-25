# Design

## Context

- `stage.py` calls `sew_json` when the scene was empty, else `sew_all`.
- `sew_json` and `set_folds` go through `prepare_reimport`, which raises `REIMPORT_PRESERVATION_UNAVAILABLE` unless `md.reimport_adapter` exists. A search of the source found nothing that sets it. Read from the code; not run live.
- MD's changelog (https://developer.marvelousdesigner.com/changelog.html): `ExportPatternJSON` and `ImportPatternJSON` are deprecated since 2026.1 and always return `False`; CPX replaces them. But the repo measured both working on 2026.1.219 (`marvd-measured.md`), and they still exist on the owner's 2026.1.237. Their behaviour on .237 is **unverified**.
- `ConvertPatternJSONToCPX` and `ImportPatternCPX` are documented; both replace the scene's patterns.

## Goals / Non-Goals

**Goals:** a staged build that finishes on any build, whatever the JSON calls do.

**Non-Goals:** recovering the JSON route's speed.

## Decisions

- **Default to `sew_all`; use `sew_json` only when an adapter is present.** This holds whatever the live check finds, so work need not wait for it.
- **Check folds before `build_fabrics` and `place`,** because both change the scene.
- **Keep `sew_json`** for a runtime that supplies the adapter. If the live check shows the calls dead on .237, a follow-up removes it.

## Risks / Trade-offs

- [Pleats and collars lose their fold angles] → refused openly instead of silently; the recipes name geometric pleats as the alternative.
