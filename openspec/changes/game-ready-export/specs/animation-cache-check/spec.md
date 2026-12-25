# Spec Delta

## Purpose

Lets the user check an exported Alembic garment animation offline, before it is used in Blender, iClone or Unreal, for faults that are easy to miss by eye.

## ADDED Requirements

### Requirement: Duration matches the intended frames and rate
The check SHALL compare the time span stored in the Alembic file with the span given by the expected first frame, last frame and frame rate, and SHALL fail when they differ by more than half a frame.

#### Scenario: Correct file
- **WHEN** a file holds frames 0 to 98 at 30 frames per second and the caller expects exactly that
- **THEN** the duration check passes and the report shows both spans

#### Scenario: Exported at the wrong rate
- **WHEN** a 24 frames-per-second animation was written as 30 frames per second
- **THEN** the check fails and the report shows the expected and the stored span

#### Scenario: Recording cut short
- **WHEN** the stored span ends more than half a frame before the expected last frame
- **THEN** the check fails and names the last frame found

### Requirement: Geometry is usable in every frame
The check SHALL report the vertex count of each mesh and SHALL fail when a count changes between frames, a mesh is empty or a position is not a finite number.

#### Scenario: Vertex count changes
- **WHEN** a mesh has a different number of vertices in two frames
- **THEN** the check fails and names the mesh and the first frame that differs

### Requirement: A still garment is reported
The check SHALL report the largest vertex movement over the range and SHALL fail when no vertex moves.

#### Scenario: Nothing moves
- **WHEN** every frame holds the same positions
- **THEN** the check fails and says the file holds no movement

### Requirement: The check states what it does not prove
The check SHALL leave the file unmodified and SHALL state that passing says nothing about how the cloth looks.

#### Scenario: Passing file
- **WHEN** all checks pass
- **THEN** the report lists the measured values and says cloth quality was not judged
- **AND** the file's bytes are unchanged
