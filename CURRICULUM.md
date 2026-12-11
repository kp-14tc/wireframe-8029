# Wireframe 8029 curriculum

Wireframe 8029 teaches FRC electrical integration with Systemcore as the default controller. The core course covers about 16 hours of estimated lesson and guided exercise time. Independent construction, diagnostic practice, and the design review take additional time.

## Sequence

| Unit | Engineering outcome | Representative work |
| --- | --- | --- |
| 1 · FRC Electrical Architecture | Trace separate power, data, and control paths | Build and assess a protected Systemcore robot with two CAN buses |
| 2 · Systemcore Hardware & Configuration | Identify hardware and verify compatible controller software and networking | Inspect the hardware, choose a recovery path, and commission the virtual controller |
| 3 · Power Distribution & Protection | Plan protected branches and quantify path losses | Compare loaded voltage, terminal specifications, and breaker evidence |
| 4 · CAN Communication | Build and diagnose independently terminated networks | Map physical ports to code, grade addresses, and budget bus traffic |
| 5 · Motors & Controllers | Integrate Kraken and NEO systems and interpret current and speed | Verify configuration through restart and distinguish lack of command from a stalled load |
| 6 · Connectors & Harnesses | Plan and inspect mating views, contacts, and cable routes | Build the training adapter and document the review for a moving harness |
| 7 · Smart I/O, Sensors & Networking | Check sensor, radio, and controller interfaces | Interpret Smart I/O compatibility, encoder sign and zero, and wired versus wireless reachability |
| 8 · Batteries, Current & Brownouts | Distinguish source sag from connection loss | Compare two load points and quantify local voltage loss and heating |
| 9 · Electrical Design & Integration | Design for access, inspection, repair, and cross-team handoff | Produce layout, conductor, branch, and CAN schedule records |
| 10 · Competition Troubleshooting | Test competing causes with independent evidence | Diagnose seeded failures and compare meter readings, device discovery, and logs |
| 11 · Legacy roboRIO & Migration | Inventory and verify changes in electronics and software | Compare controller profiles and check migration decisions |
| 12 · Capstone Design Review | Defend a Systemcore design using project data and observations | Review a competition-scale training robot and a repair record |
| 0 · Optional Electrical Foundations | Confirm measurement safety and basic circuit reasoning | Use the virtual meter and qualify through the four-question placement assessment |

## Evidence

- A correct lesson check completes the lesson and records Familiar for the measured skill. Opening a page or launching a lab adds no evidence.
- A correct unassisted first response demonstrates Proficient. Two distinct unassisted applications demonstrate Mastered. Each case counts once across focused, unit, and mixed practice. Seeded voltage variants count as one drill family. Hints and immediate retries contribute practice evidence without advancing mastery.
- Lessons remain navigable. Prerequisite links identify recommended review, and Progress recommends an eligible unfinished core lesson. A recent missed or coached application, or independent evidence at least 60 days old, prompts review while preserving recorded mastery. A single fully correct placement session clears the two optional foundations prerequisites.
- Practice provides lesson-specific transfer, unit assessments, mixed review, four distinct mixed mastery sets, seeded numeric scenarios, and a terminal-level construction challenge. A saved reference project alone fails the wiring challenge, which requires two healthy isolated CAN networks, specified IDs, separate protected branches, and a working main path.
- Progress preserves correct and incorrect attempts, hints, and mode in local browser storage. It supports JSON export, merging a validated earlier export, and resetting assessment history.
- Each skill has a transfer case and at least two distinct verification forms, including some shared with mixed practice. Verification offers an unseen case first. If every form has been seen, successfully complete the related lesson check or a different unassisted case before rechecking. The history marks this as a recheck. A correct unassisted recheck can verify that case once, so a first mistake does not cap mastery and repeating one case never creates two distinct passes.
- Numeric fields use the displayed unit for bare numbers and accept compatible labelled units. For example, `720 mV` is equivalent to `0.72 V`. Tolerances are applied after conversion. Dimension mismatches and malformed quantities must be corrected before grading.
- Physical battery handling, crimping, connector installation, live measurements, and powered mechanism operation require supervised practice and review. The capstone is a team training assessment.

## Maintain the course

Add or edit lessons in `src/content/curriculum.ts`, `src/content/coreApplications.ts`, `src/content/controllerStudios.ts`, or `src/content/engineeringStudios.ts`. The curriculum composes them by unit, preserving the primary sequence within each unit. Use a stable lesson ID because it appears in URLs and stored attempts. Give each lesson a motivating problem, worked reasoning, an exercise that matches the available simulator, a separate transfer problem, and primary source IDs. Match numeric tolerances to the requested precision and state the unit in the answer field. Treat hypothetical values as educational examples.

The lesson rendering and grading code live in `src/features/learning`. Keep arbitrary score metadata out of the electrical engine. If a new simulator produces independent evidence, record a stable lesson ID, a question ID that identifies the independent application, and first-attempt and hint metadata derived from actual learner history.
