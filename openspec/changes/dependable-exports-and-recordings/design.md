# Design

## Context

- `analyze_output_path` asks for confirmation when a destination is outside the guarded roots. For single direct exports (`ExportOBJW`, `ExportFBXW`, `ExportUSDW`, `ExportAlembicW`, `ExportZPrj`, `ExportZPrjW`) the dispatcher's `_ordinary_export_path` then refuses anything outside the grant's `allowed_output_roots`. The user confirms something that cannot succeed.
- `_grant_output_roots` resolves each root, which turns a mapped drive letter into its network path. `_ordinary_export_path` compares with the path as written, so they never match. Read from the code; not reproduced on a mapped drive.
- `_ordinary_export_path` refuses reparse points on purpose.
- The recording readback reads 16 layers before and 16 after: 32 getter calls. That they can exhaust a finite allowance after the recording follows from the code and has not been seen live.

## Goals / Non-Goals

**Goals:** refuse early with a reason the user can act on; keep the dispatcher's check as the final word.

**Non-Goals:** changing the confirmation rule for overwrites or for `save_project`.

## Decisions

- **The engine refuses first; the dispatcher check stays.** Both use one shared list of direct export functions.
- **The grant lists each trusted root both as written and as resolved.** Alternative rejected: resolving the destination in the dispatcher, which would weaken the comparison with the exact path MD returns.
- **Junctions stay refused.** Following them would let a folder inside a trusted root point anywhere.
- **Reserve the readback with the existing counter (`ensure`)** before the first getter, from the same constant the readback loops over.

## Risks / Trade-offs

- [The grant decides where files may be written] → security review before merging.
- [An identical re-recording may look like no change] → separate live investigation. Rule in force: record once per opened project (`marvd-measured.md` section 11).
