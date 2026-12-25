# Spec Delta

## Purpose

Shows, before sewing, whether each piece stands where the script asked for it, because a piece on the wrong side of the body twists the garment without any error.

## ADDED Requirements

### Requirement: Actual placement is compared with the request
The helper SHALL report, for each placed piece, the requested arrangement, the arrangement read back and the measured 3D position, with a result of match, mismatch or unknown.

#### Scenario: Piece on the wrong side
- **WHEN** a piece was requested on the wearer's left and its measured centre is on the right
- **THEN** the piece is reported as a mismatch with both sides named

#### Scenario: Requested value not applied
- **WHEN** the arrangement read back differs from the requested X, Y or distance value
- **THEN** the piece is reported as a mismatch with both values

#### Scenario: No known rule for the plate
- **WHEN** the direction rule for an arrangement point is not known for this avatar
- **THEN** the side is reported as unknown, never as a match

### Requirement: The check changes nothing
The placement check SHALL only read the scene.

#### Scenario: Mismatch found
- **WHEN** a mismatch is reported
- **THEN** every piece keeps its placement and the script decides what to do

### Requirement: The direction of X can be measured on the avatar
On request, the helper SHALL measure which way X runs for a given arrangement point by placing a temporary piece at two X values, and SHALL use the result only for that avatar and point.

#### Scenario: Avatar runs the other way
- **WHEN** the measured direction contradicts the built-in rule
- **THEN** the measured direction is used for that point and the report says it was measured

#### Scenario: Temporary piece removed
- **WHEN** the measurement ends, with or without an error
- **THEN** the temporary piece is gone and the pattern count is the same as before
- **AND** if it could not be removed, the error names it
