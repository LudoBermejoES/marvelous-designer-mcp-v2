# Spec Delta

## Purpose

Defines what the in-app plug-in observes before it admits a change, and which part of that observation may be reused so that checks become cheap without becoming weaker.

## ADDED Requirements

### Requirement: Executable identity is read once per process
The plug-in SHALL read the running application's executable in full at most once per process while that file's path, size and modification time stay the same, and SHALL report the same digest on every observation.

#### Scenario: Repeated observations
- **WHEN** two authoring observations are made in the same process and the executable has not changed
- **THEN** the executable's contents are read only for the first one
- **AND** both report the same digest and the same qualification result

#### Scenario: Executable replaced on disk
- **WHEN** the path, size or modification time differs from the one the digest was computed for
- **THEN** the executable is read and hashed again before any qualification is reported

#### Scenario: File changes while it is being hashed
- **WHEN** size or modification time differ between the start and the end of the read
- **THEN** the qualification is reported as unavailable
- **AND** the digest is not reused

### Requirement: A failed read is never reused
The plug-in SHALL report the qualification as unavailable when the executable cannot be read, and SHALL try again on the next observation.

#### Scenario: Temporary read failure
- **WHEN** the executable cannot be opened during one observation and can be opened during the next
- **THEN** the first reports the qualification as unavailable with a reason
- **AND** the second reads the file and reports normally

### Requirement: Only the executable digest is reused
The plug-in SHALL observe instance, document identity, document epoch, native function signatures, build version and scene afresh on every authoring observation.

#### Scenario: Document changes after the digest was stored
- **WHEN** the document epoch changes between admission and the change itself
- **THEN** the change is refused exactly as it is without a stored digest

#### Scenario: Native signature differs
- **WHEN** a required native function is missing or its signature differs on a later observation
- **THEN** that observation reports the qualification as unavailable even though the digest was reused
