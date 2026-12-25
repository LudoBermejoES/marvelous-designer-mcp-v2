# History worth keeping

This file replaces the progress reports, receipts, work orders and incident records that used to
fill `docs/`. It holds only what is still useful and is not written down in `architecture.md`,
`safety-and-verification.md`, `ARRANGEMENT_PLATES_MD2026.md` or the references under `skills/`.

The originals are in the tree of commit `fd84247076da22eac7dd17bc809b228c403a7b98`:

`git show fd84247:docs/WORK_ORDER_STATUS_20260921.md` prints one of them.

Each item ends with its source file (relative to `docs/` in that commit) and date. "In code" names
the place that still carries the rule today, checked on 2026-12-25. Measurements come from the
sources and were not repeated. PROGRESS.md means
`full_completion_20260927/PROGRESS.md` and native-run.md means
`remaining_work_20260923/native/native-run.md`. Builds are written as their third number: 149 is
2026.1.149.58486, 263 is 2026.1.263.59265.

There are two runtimes. The **v2 authoring** runtime serves ordinary garment work and is what
`architecture.md` describes. The **v3/v4 qualified** runtime adds a broker process, a SQLite state
store, signed commands and one-time native permits. Most rules below come from the second one.

## 1. Safety rules and why they exist

**A returned value is not proof of an effect.** Adding a seam that already exists returns `True` and
leaves the seam count unchanged, and many setters return `None`. Success needs a readback of the
scene; delivering a click or getting an answer proves only transport.
(WORK_ORDER_STATUS_20260921.md, 2026-09-21)

**An unknown outcome is settled by observation, never by running it again.** Recovery sorts
unfinished work into five classes. In code: `src/marvd_mcp/broker/recovery.py`.

| Class | Meaning | What may happen |
|---|---|---|
| `empty_orphan` | the writer is quarantined, every request is settled | adopt and resume |
| `no_native_permit` | the permit was never used, so MD was never entered | cancel, never report success |
| `late_receipt` | MD's signed receipt exists but was not recorded | record it, no second call |
| `effect_unresolved` | MD was entered and no receipt exists | stay blocked until MD itself is observed |
| `legacy_effect_unknown` | old protocol, a missing marker proves nothing | needs an operator decision |

**An operator decision must come from a person.** Once an agent generated the decision id itself, on
the strength of a general "approved", and that settlement had to be marked provisional. For
`legacy_effect_unknown` the id must trace back to the user.
(RESOLUTION_REVIEW_20260922.md, 2026-09-22)

**Recovery adds records and deletes none.** No row, receipt or request file is removed, and no lock
is released because time has passed. A wrong settlement is corrected with a new record that
invalidates it. (RESOLUTION_REVIEW_20260922.md, R2_RECOVERY_PROGRESS.md, 2026-09-22)

**An abandoned mutex means the holder died, not that its call succeeded.** In code:
`src/marvd_mcp/shared/fence.py`. In the same way, a new broker marks the jobs of a dead one as
unknown with `LEADER_LOST` and does not run them again. (R1_BROKER_PROGRESS.md, R2_RECOVERY_PROGRESS.md, 2026-09-22)

**A second click for the same request is safe; a second request is not.** The step from `issued` to
`entering` is a compare-and-swap in the store, so a repeated wake-up is refused with
`COMMAND_ALREADY_ENTERED`. In code: `src/marvd_mcp/state/execution.py`.
(PROGRESS.md, 2026-09-28)

**The broker owns every wake-up.** A start-up watcher that drained the queue by itself would be a
second delivery path. `scripts/md_v3_autostart.py` therefore still accepts `--drain-pending` but
refuses to act on it. Do not make it work again.
(R3_BOOTSTRAP_PROGRESS.md, 2026-09-22; the refusal is in the code)

**The routes a checkpoint can undo are a short explicit list.** `CHECKPOINT_RECOVERABLE_ROUTES` in
`src/marvd_mcp/state/compensation.py` holds scene-local edits only. Exports, imports, deletions and
external calls must never be added: reopening a checkpoint cannot undo a file on disk or another
program. `READ_ONLY_RETIREMENT_ROUTES` beside it is explicit for the same reason.
(WORK_ORDER_STATUS_20260921.md, 2026-09-22)

**Saving a checkpoint moves the open document.** `ExportZPrjW` makes the checkpoint file the active
path in MD. Without the save-as alias in `src/marvd_mcp/broker/documents.py` the next observation
sees a new document, and every sealed reference and rollback grant stops matching.
(native-run.md, 2026-09-24)

**A checkpoint does not cover everything:**

- The animation timeline is not restored. Capture start, end and current frame and set them back.
  (WORK_ORDER_STATUS_20260921.md, 149, 2026-09-22)
- Reopening a `.zprj` drops every fabric no pattern uses and renumbers the rest. The qualified
  runtime therefore saves each declared fabric as a `.zfab` beside the checkpoint and adds the
  missing ones back; match fabrics by unique name, never by index. In code:
  `src/marvd_mcp/workflows/fixture.py`. (native-run.md, 149, 2026-09-24)
- A fabric added back from such a `.zfab` returns an empty `styleChipList`, so its material cannot
  be shown to be identical. (PROGRESS.md, 149, 2026-09)

**Rolling back an install must not restore whole config files.** The Codex application rewrites
unrelated parts of its `config.toml` after installation. Restoring the backup would discard those
edits, so rollback refuses when the file changed, and the narrower route removes only its own
entry. In code: `src/marvd_mcp/installation_rollback.py`, `install_v3.py`.
(WORK_ORDER_GAPS_20260922.md, 2026-09-22)

**The folder with keys and the state database stays outside every export root and is never
published.** (FINAL_FIXTURE_LAYOUT.md, 2026-09; not traced in code)

**Not every server change needs the plug-in registered again.** Only the files in `WIRE_ABI_FILES`
(`src/marvd_mcp/shared/kernel_abi.py`) must match byte for byte between server and plug-in; a
difference stops with `KERNEL_WIRE_ABI_DRIFT`. Other differences are reported as logic drift.
Every file in `src/marvd_mcp/shared/` is part of the plug-in bundle, so any edit there changes the
bundle hash. (R5_WORKFLOW_PROGRESS.md, 2026-09-22; MASTER_IMPLEMENTATION_PLAN.md, 2026-12-03)

**Evidence belongs to the exact code it was measured on.** A changed file invalidates the evidence
of everything that depends on it. Dynamic loading hides dependencies from an import scan, so a
change in `shared/` or `plugin/` invalidates the whole group. The scope text is part of the
evidence key: use `DEFAULT_SOURCE_SCOPE` from `src/marvd_mcp/evidence.py`, because two different
wordings twice produced two keys for one deployment.
(R4_APPLICABILITY_PROGRESS.md, WORK_ORDER_STATUS_20260921.md, 2026-09-22)

## 2. Incidents and their real causes

**"The accessibility provider is dead."** Every UI call hung for 30 to 45 seconds, and the host was
blamed; a reboot did not help. There were two real causes, both inside MD:

1. An "Autosave Recovery" dialog at start-up. MD writes `.no_recover` in its autosave folder on a
   normal exit; a killed instance leaves none, so the next start asks.
2. The CONNECT web page restored as the *current* Library tab.

Look at the MD window, or take a picture of it, before concluding anything about Windows. In code:
`pending_autosave_recoveries` and `BLOCKING_LIBRARY_TABS` in `scripts/native_driver_support.py`.
(PROGRESS.md, 149, 2026-09-28 and 2026-09-29)

**Every edit was refused after a script had been stopped.** A probe started from a tool call shared
that call's Windows job object and died with it, leaving its writer lease behind; the lease has an
owner token and cannot simply be cleared. Start long live scripts detached and let them finish.
Stopping a script with Ctrl+C can also end an MD started from the same console.
(WORK_ORDER_PROBLEMS_20260922.md; PROGRESS.md, 2026-09-28)

**Clicks timed out while MD was healthy.** Windows lets the focused program keep the foreground, so
`SetForegroundWindow` failed without an error whenever a terminal had focus. The symptoms are
`UI_WORKER_TIMEOUT` and `UI_FOCUS_MISMATCH`. (PROGRESS.md, 2026-09-28)

**A click ran the plug-in of a retired installation.** MD caches its plug-in menu. After registering
again, Plug-in Manager > Refresh has to run before the new plug-in is reachable. In code:
`_refresh_plugin_registry` in `src/marvd_mcp/ui.py`. (WORK_ORDER_GAPS_20260922.md, 2026-09-22)

**One missed click blocked every later call.** Its start-up intent expired but stayed on disk, and
reading it raised an error each time. Expired intents are now archived; live ones never are.
(native-run.md, 2026-09-24)

**A completed read locked the writer.** `GetTotalEndAnimationFrame()` returned `-inf` for a document
without animation, the codec refused it, and the finished read became an unknown outcome. MD uses
`-FLT_MAX` and `-inf` for "no value". In code: the frame value normalizer in
`src/marvd_mcp/animation_bindings.py`. (IMPLEMENTATION_RECEIPT_20260922.md, 149, 2026-09-22)

**An unchanged MD was reported as changed.** Default values of the export options move during a
session: `bSaveColorWaysSingleFile` was `True` before an export and `False` after it. Compare field
names and types, not values. In code: `_same_option_schema` in `src/marvd_mcp/animation_motion.py`.
(PROGRESS.md, 149, 2026-09-28)

**Every recipe failed to find its outline.** The base line reported MD's own shape index as its
child index, while the code recognises the outline by `child_index is None`. The reported identity
and the native index used for `GetLineLength` are two separate values; keep them so.
(WORK_ORDER_GAPS_20260922.md, 149, 2026-09-22)

**Logon start had never worked.** The generated `.cmd` still contained the literal text `${dep}`, and
the watcher read every mismatch as "try again", forever. Retries are now capped and mismatch codes
kept apart. (R3_BOOTSTRAP_PROGRESS.md, 2026-09-22)

**Start-up notices blocked unattended runs.** `scripts/md_suppress_startup_notices.py` turns them off. (R3_BOOTSTRAP_PROGRESS.md, 2026-09-22)

## 3. Measured behaviour of MD not covered by the skill references

- `GetFabricCount()` counts the current colorway only by default and can return 0. Use
  `GetFabricCount(False)`. This probably explains the "unreliable" note in `api-reference.md`.
  (WORK_ORDER_STATUS_20260921.md, 149, 2026-09-22)
- `MovePatternPoint` takes new absolute coordinates, not a distance, and returns `None`. The
  `Pattern index` inside `GetPatternInputInformation` is a local number, not the index you passed.
  (final_closeout_20260926/DIMENSION_EDIT_HANDOFF.md, 149, 2026-09)
- `GetAllStitchProperty` returned empty lists even with seams present.
  (WORK_ORDER_STATUS_20260921.md, 149, 2026-09-22)
- `GetClothPositions` left its list empty in every state tried on 149: garment loaded, after
  simulation, after a frame change, with a pre-sized list. Current code still samples through it for
  the qualified routes, so test it on the build in use; an OBJ export is the fallback.
  (COMPLETION_AUDIT_20260922.md, 149, 2026-09-22)
- `ExportFBXW` wrote the same avatar pose whatever frame was current (six exports, one pose
  signature), yet an earlier run with another clip got three correct poses: check, do not assume.
  In code: `MOTION_OBSERVE_HOST_POSE_FRAME_INDEPENDENT` in `src/marvd_mcp/motion_observation.py`.
  On 263 a posed OBJ export needs an Alembic pose refresh first. (PROGRESS.md, 149, 2026-09-28; MASTER_IMPLEMENTATION_PLAN.md, 263, 2026-12)
- `ImportFBX` loads avatar motion only with `bCreateAvatarJointAnimation=True`; the default is
  `False`. (PROGRESS.md, 2026-09)
- `ImportAlembic` with an avatar that is not in A or T pose opens a dialog about arrangement points
  and blocks until someone answers. The call itself then succeeds. (PROGRESS.md, 149, 2026-09-29)
- Steps completed is not the same as settled: a skirt missed the settling criterion after 672 steps.
  Judge a drape by measured movement. Going to the first frame reapplies the recorded cache over the
  garment and undoes a newer drape. (PROGRESS.md, 2026-09)
- Blender reads the OBJ material value `Ns` as roughness `1 - sqrt(Ns / 1000)`.
  (WORK_ORDER_STATUS_20260921.md, 149, 2026-09-22)
- An unsaved project reports its path as the text `NULL` on 263, not as an empty string.
  (MASTER_IMPLEMENTATION_PLAN.md, 263, 2026-12)
- `ExportTurntableImages(count)` with one argument runs without a dialog on 263 and writes to MD's
  temporary folder. The ray-traced render route was not available in the Personal edition, which
  also has a single colorway. (MASTER_IMPLEMENTATION_PLAN.md, 263, 2026-12)

**Misspelled names in the SDK are correct.** Never "fix" them: `DistribueInternalLinesbetweenSegments`,
`SetPatternPieceSametapingWidth`, `SetAvatarTexureMap`, `GetAvatarTexureMap`, `_roationAngleOptions`,
`bUseInifinteSeams`, `unifiedTextureBakeRelateive`, `boolAlignBottonToGround`, `mimeNmae`,
`DefualtLine`. (MASTER_IMPLEMENTATION_PLAN.md, 263, 2026-12)

## 4. Qualifying an MD build

Features that depend on measured physical meaning (semantic patterns, sewing, arrangement,
preservation) run only on a build that was measured. In code:
`src/marvd_mcp/shared/build_qualification.py`.

- A record is keyed by feature, SHA-256 of the MD executable, build, Python ABI, dispatcher and
  source versions, and the complete set of function signatures. No wildcards and no partial match.
- Records come from installed code and its calibration file; a request cannot supply one.
- Without a record the answer is `BUILD_SOURCE_UNQUALIFIED:<feature>`. That is by design, and the
  plain API functions still work. The records were made for 149 and 263. For any other build,
  measure again; do not copy a record or loosen the comparison.
- A changed source version gives `BUILD_SOURCE_IMPLEMENTATION_CHANGED`: measure again.

Measured on 263, for the qualified routes: grain line zero points along pattern +Y and turns
counterclockwise over 360 degrees; arrangement offsets are 2 mm per unit, with orientation zero at
180 and sign -1, for the stock Mia and Luka avatars. For hand-written placement follow the sign rule
in `marvd-measured.md`. (MASTER_IMPLEMENTATION_PLAN.md, 263, 2026-12)

GPU simulation was never qualified: CPU, `SetSimulationQuality(0, 0)`, is the verified mode on 263,
and `scripts/probe_263_gpu_sim.py` is the comparison to run first.
(MASTER_IMPLEMENTATION_PLAN.md, 2026-12)

Rules for a qualification run
(final_closeout_20260926/05_EVIDENCE_AND_SOURCE_IDENTITY.md, 06_NATIVE_AND_DEPLOYMENT_RUNBOOK.md, 2026-09-26):

- One run uses one MD process, started by the run and identified by pid, start time and executable
  hash. Never pick or kill an MD by its process name; the user may have one open.
- Read a reopened file before repairing anything in it, and report raw and repaired separately.
- Reusing an old recording is a replay. Never report it as a live run.
- A matching hash proves the bytes are the same, not that MD produced them. Only the signature check
  on the original machine does that.

## 5. Limits still open

- No getter gives collisions or world positions, so clearance from the body cannot be read from MD.
  The avatar mesh is open, so an inside/outside test on an export proves nothing either.
  (R5_R7_BLOCKERS.md, COMPLETION_AUDIT_20260922.md, 2026-09-22)
- MD exposes no scene revision and no stable vertex identity. A complete restore cannot be proven,
  only the fields that are read back.
  (implementation_20261115/IMPLEMENTATION_PROGRESS_AND_BLOCKERS.md, 2026-11-16)
- A sign-in or licence dialog needs the user. It is never automated. (R5_R7_BLOCKERS.md, 2026-09-22)
- The broker refuses a client with another Windows user id, but this was never tried with a second
  user or session. (R1_BROKER_PROGRESS.md, 2026-09-22)

## 6. Unconfirmed

- **Pattern JSON.** The 2026.1 documentation says `ExportPatternJSON` and `ImportPatternJSON` always
  return `False`; `marvd-measured.md` records both working. The qualified routes use the export only
  on a build whose installed record allows it. Check on the build in use.
  (implementation_20261115/remaining_design_026e31f/README.md, 2026-11)
- **`ConvertPatternJSONToCPX`** is said to replace the open scene. Save first.
  (same README.md; MASTER_IMPLEMENTATION_PLAN.md, 2026-12)
- **Recording.** Early runs on 149 armed the recorder and got no animation layer; a later one did.
  Follow the recipe in `marvd-measured.md`, section 11. (PROGRESS.md, 2026-09)
