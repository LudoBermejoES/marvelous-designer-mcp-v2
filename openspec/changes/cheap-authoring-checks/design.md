# Design

## Context

`_authoring_observation` calls `_pattern_binding_contract`, which calls `native_pattern_binding.qualify`, which hashes the running executable. One change makes about four `authoring_context` round trips, plus one observation inside the change itself.

Measured from the signed request/response files of 24-25 December 2026 on MD 2026.1.237. `duration_ms` is all time inside the plug-in, not only MD's own work.

| | Whole log | One kimono animation run |
|---|---|---|
| Total | 989 s of round trips | 58.9 s wall |
| `authoring_context` | 1,130 calls, 573 s | 40 calls, 21.1 s |
| Other plug-in work | 355 s | about 28 s |
| File transport | 61 s, median 38 ms per call | 2.2 s |

A check has a median of 0.506 s whatever the scene; simple reads take 0.016 s. Hashing the executable on its own, outside MD, took 0.51-0.56 s.

**Inferred, not profiled inside MD:** that the hash is the cause. Matching durations and the code path support it. Counting the hash inside each change too gives about 70% of the log and 44% of the run.

## Goals / Non-Goals

**Goals:**
- One full read of the executable per MD process; the same answers as today in every other respect.

**Non-Goals:**
- **A Rust rewrite, whole or partial.** An infinitely fast server could save at most about 10 s of that 58.9 s run (transport plus gaps, which include sleeps and database work); this change should save about 26 s. `hashlib` already runs in C, and importing the server takes 0.85 s once. The plug-in must stay in Python: MD's plug-in page (https://developer.marvelousdesigner.com/register.html) lists only `.py`, and no MD C++ SDK was found in its docs or near the top of its install folder. Cost: about 250 modules, 310 test files, code verified by hash, and an upstream that stays in Python. *What would change this:* a profile taken after this change showing that server or broker CPU, not waiting, dominates; or an official MD C++ SDK.
- Fewer checks, or trust carried from one check to the next.

## Decisions

- **Keep one entry in memory, keyed by path, size and `mtime_ns`,** beside `qualify`. A hot reload of the shared code drops it, which costs one more hash. Alternatives: a file on disk (needs signing, outlives the process); hashing part of the file (weaker identity).
- **Take size and time from the open file, before and after the read.**
- **Store successes only.**

## Risks / Trade-offs

- [Someone replaces the executable and restores size and time] → that needs write access to MD's folder, which already allows changing what MD runs. The security review confirms or rejects this.
- [Saving smaller than inferred] → the live bead measures it. If checks stay slow, profile before changing more.
- [Conflict with md-ra5 and md-pe9, which edit the dispatcher] → this edit belongs in `native_pattern_binding.py`.
