# Proposal

## Why

Every authoring check inside Marvelous Designer (MD) reads and hashes MD's whole 200 MB executable again. Over 1,497 signed calls (24-25 December 2026) this appears to take about 70% of all round-trip time, roughly 2.5 s per change to the garment.

## What Changes

- The executable's SHA-256 is computed once per MD process and reused while the file is unchanged.
- Everything else a check does stays live on every call: instance, document, epoch, native signatures, build version, scene.
- The number of checks around a change stays the same.

## Capabilities

### New Capabilities
- `authoring-admission`: what is observed before a change is admitted, and what may be reused between observations.

### Modified Capabilities

## Impact

- `src/marvd_mcp/shared/native_pattern_binding.py` (`qualify`), reached from `_authoring_observation` in `plugin/marvd_mcp_dispatcher.py`.
- It runs inside MD on the path that admits changes: needs a security review and a live check.
- No change to the request protocol, tools or stored data.

## Non-goals

- Removing or merging any check around a change: they are part of the safety contract.
- Rewriting anything in Rust. The numbers, and what would change that answer, are in design.md.
- The separate digests of the v3 deployment bootstrap (`shared/bootstrap.py`).
