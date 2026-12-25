# Spec Delta

## Purpose

Defines where direct exports may be written and guarantees that a refusal arrives before the user is asked to confirm anything or the application is touched.

## ADDED Requirements

### Requirement: No confirmation for an export that will be refused
The server SHALL refuse a direct export whose destination lies outside every approved output root without issuing a confirmation token and without sending the export to the application.

#### Scenario: Destination outside every root
- **WHEN** a direct export names a folder outside the runtime's own roots and the user's trusted roots
- **THEN** the call is refused with effect none and no confirmation token
- **AND** the message names the destination and the approved roots

#### Scenario: Overwriting inside an approved root
- **WHEN** the destination already exists inside an approved root that is not user-trusted
- **THEN** a confirmation is still required, as before

#### Scenario: Later writes stay possible
- **WHEN** an export has been refused for its destination
- **THEN** the next authoring change is admitted normally

### Requirement: Trusted folders on mapped drives are accepted
The server SHALL accept a direct export below a trusted folder that is written with the same mapped or substituted drive letter the user configured.

#### Scenario: Project on a mapped drive
- **WHEN** the trusted folder and the export path use the same mapped drive letter
- **THEN** the export is admitted

#### Scenario: Different spelling of the same place
- **WHEN** the export path as written is outside every approved root although it resolves to a place inside one
- **THEN** it is refused before confirmation and the message names the path to use

### Requirement: Links and junctions stay refused with a usable message
The server SHALL refuse, before confirmation, a direct export whose path passes through a junction or symbolic link, and SHALL name the resolved folder in the message.

#### Scenario: Project folder reached through a junction
- **WHEN** any folder in the destination path is a junction or symbolic link
- **THEN** the export is refused with effect none
- **AND** the message gives the resolved path, which the user can trust and use instead
