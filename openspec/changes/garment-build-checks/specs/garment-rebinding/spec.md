# Spec Delta

## Purpose

Lets a garment script continue after its project has been reopened, when the application may have renumbered its parts, without ever acting on the wrong one.

## ADDED Requirements

### Requirement: Parts are found by exact name
The helper SHALL return the current index of each requested pattern and fabric by exact name, read from the open project, and SHALL NOT use an index remembered from before the project was opened.

#### Scenario: Fabrics renumbered
- **WHEN** a project is reopened and two fabrics have swapped indices
- **THEN** each requested name is bound to its new index

### Requirement: Missing and repeated names are refused
The helper SHALL refuse the whole request, before any change, when a requested name is missing or belongs to more than one part of that kind.

#### Scenario: Repeated name
- **WHEN** two patterns carry the requested name
- **THEN** the request fails, naming the name and every index that carries it
- **AND** no binding is returned for any part

#### Scenario: Missing name
- **WHEN** a requested fabric name is not in the project
- **THEN** the request fails and lists the names not found

### Requirement: Internal lines are not carried over
The helper SHALL drop the remembered internal-line indices of every part it binds again.

#### Scenario: Sewing to an internal line after reopening
- **WHEN** a script uses an internal line remembered from before the project was reopened
- **THEN** it fails with a message that the line must be created again in this session
