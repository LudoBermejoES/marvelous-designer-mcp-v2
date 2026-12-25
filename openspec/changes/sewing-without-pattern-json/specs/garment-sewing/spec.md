# Spec Delta

## Purpose

Defines how the garment-authoring helpers apply seams and folds, so that a route the application or runtime does not support never leaves a half-built garment behind.

## ADDED Requirements

### Requirement: A staged build sews without the import route
The staged build SHALL sew a garment with ordinary sewing calls whenever the pattern-import route is not known to be usable, whether or not other garments are in the scene.

#### Scenario: Empty scene, import route unavailable
- **WHEN** the first garment of a scene is built and the import route is unavailable
- **THEN** all its seams are created with ordinary sewing calls
- **AND** the seam check runs as for any other garment

### Requirement: Unavailable folds are refused before the build
The staged build SHALL refuse a garment that asks for fold angles, before it creates any pattern or fabric, when fold angles cannot be set in this runtime.

#### Scenario: Garment with folds
- **WHEN** a garment module defines folds and the import route is unavailable
- **THEN** the build stops before the scene is changed
- **AND** the message says folds are unavailable and why

### Requirement: Setting folds directly gives a clear refusal
The fold helper SHALL fail without changing the scene when the pattern export returns failure or the scene cannot be preserved, and SHALL name which of the two it was.

#### Scenario: Export returns false
- **WHEN** the application's pattern export returns false
- **THEN** the helper fails before any import and says the application no longer supports this route
- **AND** every pattern keeps its index and 3D state
