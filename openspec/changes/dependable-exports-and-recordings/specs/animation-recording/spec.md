# Spec Delta

## Purpose

Defines when a simulation recording may start, so that a recording that finishes in the application can always be checked and does not end as an unknown outcome for lack of allowance.

## ADDED Requirements

### Requirement: The check after a recording is reserved before it starts
When a finite native-call allowance applies, the plug-in SHALL refuse a recording before it starts unless the allowance left covers the recording and every read its confirmation needs.

#### Scenario: Allowance too small
- **WHEN** the remaining allowance is one call short of the recording plus its confirmation reads
- **THEN** the recording is refused with the required and the remaining number of calls
- **AND** no recording has started and the effect is none

#### Scenario: Allowance exactly sufficient
- **WHEN** the remaining allowance equals the recording plus its confirmation reads
- **THEN** the recording runs and its confirmation completes

#### Scenario: No finite allowance
- **WHEN** no finite allowance applies
- **THEN** the recording is admitted as before
