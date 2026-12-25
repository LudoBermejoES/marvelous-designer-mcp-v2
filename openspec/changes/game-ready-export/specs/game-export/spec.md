# Spec Delta

## Purpose

Produces a light mesh with baked textures from a finished garment for Blender, Character Creator or Unreal, and shows from the files themselves whether the result can be used.

## ADDED Requirements

### Requirement: The detailed garment is kept
The game export SHALL save the detailed garment to a project file before it changes the mesh, and SHALL stop without changing the garment when that save is not confirmed.

#### Scenario: Save not confirmed
- **WHEN** the save of the detailed version fails or its outcome is unknown
- **THEN** no particle distance, UV or mesh setting has been changed
- **AND** the export stops and says why

#### Scenario: After the export
- **WHEN** the export ends, with or without an error
- **THEN** the report names the project file that holds the detailed garment

### Requirement: The avatar is never exported
The game export SHALL write only the garment.

#### Scenario: Avatar in the scene
- **WHEN** a garment on an avatar is exported
- **THEN** the exported files hold garment meshes only

### Requirement: Success is judged from the files
The game export SHALL report success only when the mesh and every requested texture were written by this run, are not empty, and pass the offline check.

#### Scenario: Bake produced no file
- **WHEN** the bake returns without writing a requested texture
- **THEN** the export is reported as failed and names the missing texture

#### Scenario: Old file with the same name
- **WHEN** a file from an earlier run is present and this run did not write it
- **THEN** it is not counted as a result

### Requirement: The offline check reports what a game needs to know
The offline check SHALL report size in centimetres, triangle count, mesh count and UV range, and SHALL fail when the UVs leave the 0-1 tile, a mesh has no UVs, or a limit given by the caller is exceeded.

#### Scenario: Too many triangles
- **WHEN** the caller allows 12,000 triangles and the garment has more
- **THEN** the check fails and shows both numbers

#### Scenario: Wrong unit
- **WHEN** the garment's height is outside the range the caller gave
- **THEN** the check fails and shows the measured height and the expected range
