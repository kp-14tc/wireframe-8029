# Contributing

Create a focused branch and run the checks listed in README.md. Include the model assumption or educational objective behind the change and the scenario used to verify it.

## Curriculum and references

Add an original lesson with a stable ID, goal, worked example, prerequisites, a guided exercise, source identifiers and both knowledge and transfer checks in src/content. Keep previous lesson IDs stable for existing learners. Register inspected documents in the source catalog with hardware revision, version and season scope. Check choices and numerical tolerances independently.

## Hardware and simulation

Add device kinds to the shared contracts, manufacturer profiles, UI library, import schema and terminal adapter. Test a working circuit and at least one fault. CAN connectivity requires separate High and Low conductors. Build a versioned season profile for new rules and record the manual or official announcement that supports each rule.

## Fault scenarios

In src/features/simulators/scenarios.ts, create a deterministic mutation of a known-good robot and a corrective action. Derive observations from the engine. Test the as-found failure, the repair, and the corresponding healthy measurements.

## Design and release

Use CSS custom properties for themes, retain keyboard controls, and give colors corresponding labels or line styles. Verify at desktop, tablet and mobile widths. Record scope and verification gaps in IMPLEMENTATION_STATUS.md before making a release.
