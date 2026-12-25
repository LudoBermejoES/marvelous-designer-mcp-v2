# Spec Delta

## Purpose

Shows how much the cloth still moves while it is being draped, so a person can decide whether to continue, without claiming that the drape has converged.

## ADDED Requirements

### Requirement: Movement is measured between chunks
When asked, the drape helper SHALL report the largest and the 95th-percentile vertex movement in millimetres between consecutive chunks, with the number of steps in each chunk.

#### Scenario: Three chunks
- **WHEN** a drape runs in three chunks with the measure on
- **THEN** the report holds the movement for each chunk, measured from the state before it

#### Scenario: Measure not requested
- **WHEN** the measure is not asked for
- **THEN** the drape makes no extra exports and behaves as before

### Requirement: Movement is a diagnostic, never convergence
The report SHALL label movement as a diagnostic and SHALL keep convergence unknown whatever the values.

#### Scenario: Very small movement
- **WHEN** the last chunk moved almost nothing
- **THEN** convergence is still reported as unknown

### Requirement: Meshes that cannot be compared give no number
The report SHALL give movement as unknown, with a reason, when the mesh before and after a chunk cannot be matched vertex by vertex.

#### Scenario: Remeshed between chunks
- **WHEN** the vertex count or face list of any piece changed
- **THEN** that chunk's movement is unknown and the piece is named
