# Wireframe 8029 implementation report

**Local functional release · December 12, 2026.** A student can study Systemcore architecture, construct a circuit from an empty project, wire two CAN buses, measure a fault, repair the robot and submit the result. The static application runs on the learner’s device. This report records the implemented scope of the larger product specification.

## Release inventory

| Area | Delivered |
| --- | --- |
| Learning | 12 core units, 53 core lessons, two optional foundations lessons and a placement assessment. Each lesson has an inline diagram, instruction, worked reasoning, a guided exercise, sources and a separately graded check. |
| Resource library | Search 55 tutorials, 54 official documents and 27 practical chapters from 23 videos. Browse seven topics in learning order, filter by topic or publisher name, and share searches sorted by relevance, title or publisher. Workbench inspectors link to device documentation. Harness tutorials pair click-to-load, privacy-enhanced YouTube players with locally stored diagrams and inspection checklists. |
| Assessment | 55 guided knowledge checks, 165 independent skill cases, four placement questions and 24 numeric drill variants. The independent bank includes 55 transfer problems, 94 additional verification cases and 16 mixed problems. Question formats include single choice, multiple selections, sequencing and numeric answers with compatible unit conversion. |
| Progress | Familiar, Practiced, Proficient and Mastered levels use assessment evidence, hints and first attempts. Independent case identities prevent repeated attempts at one problem from counting as two applications. Missed and aging evidence trigger review. Rechecks become available after intervening successful review. Assessment history can be exported, imported or reset. |
| Circuit tools | Terminal wiring, power distribution, multi-bus CAN, CAN frames and error counters, multimeter and diagnostic logs. Schematic and realistic views share wires and device positions. Both views route conductors around components and support draggable wire segments and fixed bends. Realistic mode places wire targets on drawn contacts and supports component close-ups. New general workbenches start with a powered four-corner SDS MK5i drivetrain. The Full robot card opens a fresh copy in realistic view without overwriting the general draft. Its square preview uses all 21 devices and 67 connections from the starter project. It adjusts spacing for the illustration and reroutes the wires without changing the workbench layout. Edits carry across circuit tabs. Use Save to keep a copy before leaving or reloading. The library includes NEO V1.1 and NEO 550 motors, a generic DC camera and an SDS MK5i assembly with two Kraken X60s and a CANcoder. The wiring, power, discovery, meter and log views read a shared project. The separate packet lab is a two-bus timing and fault-confinement exercise. |
| Hardware tools | Systemcore hardware inspection, controller configuration and network diagnostics, motor configuration, Smart I/O, and connector and harness inspection, and Ethernet/vision port wiring. |
| Applied tools | Controller migration, electrical panel layout, and the competition robot capstone. These bring the simulator directory to **15 entries**, plus a separate competition troubleshooting lab. |
| Documents | Project JSON, SVG terminal schematic and panel layout, CSV of components, branch protection, observed CAN assignments, connectors and wire schedule, printable HTML inspection sheet, migration handoff and capstone competency record. |
| Student workspace | Named general wiring projects, autosaved drafts, undo/redo, independent migration and capstone drafts, dark/light preferences, lesson and reference bookmarks, study notes, opt-in offline content and update controls. Data belongs to the current browser profile and site origin. |
| Privacy and safety | The footer links to privacy, terms and robot safety pages for high-school students aged 13+ and mentors. Settings can clear training records while preserving preferences and offline lessons. Embedded YouTube videos require confirmation before connecting. The simulator, capstone and printable inspection sheet explain the limits of virtual checks. |

### Course by unit

| Unit | Lessons | Estimated minutes |
| --- | ---: | ---: |
| FRC Electrical Architecture | 4 | 72 |
| Systemcore Hardware & Configuration | 4 | 70 |
| Power Distribution & Protection | 6 | 99 |
| CAN Communication | 6 | 101 |
| Motors & Controllers | 4 | 65 |
| Connectors & Harnesses | 5 | 96 |
| Smart I/O, Sensors & Networking | 5 | 82 |
| Batteries, Current & Brownouts | 4 | 76 |
| Electrical Design & Integration | 4 | 82 |
| Competition Troubleshooting | 5 | 94 |
| Legacy roboRIO & Migration | 3 | 58 |
| Capstone Design Review | 3 | 77 |
| Optional Electrical Foundations | 2 | 28 |

The core estimate is 16 hours 12 minutes for lessons and guided work. Independent troubleshooting and the capstone add open-ended practice. Student completion times and educational outcomes need a team pilot. See [CURRICULUM.md](CURRICULUM.md).

### Supported hardware and architectures

Systemcore is the default. It exposes five separate training buses. The NI roboRIO 1.0 and 2.0 profiles expose one native bus and their respective default output-disable thresholds. The configuration lab models selected Systemcore test-board, image, Driver Station and vendor-library combinations with USB, direct Ethernet and radio paths. The migration project requires a controller change, power and CAN connector records, and working device discovery.

The workbench has twelve component kinds: battery, main breaker, REV PDH, original CTRE PDP, architecture-specific controller, SPARK MAX, integrated Kraken X60/Talon FX, CANcoder, Pigeon 2.0, VH-109 radio, Limelight 3G and passive terminator. The PDH can expose all 24 physical channels. The original PDP provides sixteen branch outputs, a dedicated roboRIO fuse and a shared VRM/PCM fuse. Its native CAN termination jumper affects the simulated network. The radio and vision device have power behavior in this graph. Pigeon has supply and CAN discovery behavior. Smart I/O, motor control, connector inspection and packet timing use purpose-built lab models.

The motor bench includes Kraken X60, NEO V1.1, NEO 550 and NEO Vortex. MK5i selection checks the documented drive/steer role and shaft options independently of the electrical controller and adapter. The capstone uses four integrated drives, four independently controlled steer motors, four absolute encoders, intake, elevator, radio, vision and an instructional onboard IMU. The capstone grades eight electrical checks and five design and evidence checks. Students assign drive and steering hardware, set modeled motor current limits, calibrate four virtual encoders, review the competition robot layout and record a repeated supply-voltage measurement. The exported report includes the configuration, layout, component and conductor records, electrical findings, notes and outstanding physical validations. The 8 A virtual test budget and 8 mm layout margin are exercise assumptions.

### Competition troubleshooting

Sixteen reproducible case families are selectable. Seeded variants change the affected conductor, device or electrical parameter where the case supports it. Cases grade the cause, supporting evidence, safe meter procedure and repaired state. The impact case compares observations at rest and under the same simulated jolt.

| Electrical supply and load | CAN and combined faults |
| --- | --- |
| Open main breaker | One open CAN conductor |
| Open load return | Excessive termination |
| High-resistance main positive connection | High and Low split across controller interfaces |
| Elevated battery internal resistance | Same-bus identity conflict |
| High resistance in one branch return | Missing far-end termination |
| Restrictive mechanism current limit | Differential pair short |
| Open PDH branch protection | Crossed High and Low |
| Open branch return plus broken CAN conductor | Impact-sensitive CAN interruption |

A separate wired-network lab has four graded repairs covering a cable fault, missing device power, duplicate IPv4 addresses and an incorrect NetworkTables target. It models a diagnostic laptop, VH-109 AUX ports, an unmanaged switch, Systemcore and a PhotonVision coprocessor. The controller, motor, harness and Smart I/O benches also provide configuration exercises. The competition case count refers to the sixteen selectable terminal-workbench cases.

## Executed checks

| Check | Result on this release |
| --- | --- |
| TypeScript strict compilation and ESLint | Passed |
| Vitest model, integration and assessment suite | 120 passed across 16 files |
| Chrome / Playwright production browser suite | 99 passed. Coverage includes loading placeholders during a delayed full robot download, reduced motion, static link preview metadata, the workbench’s non-affiliation notice and direct link to manufacturer acknowledgments, policy links and direct visits, selective training data deletion, video consent and cancellation, video topic filtering, sorting and lesson links, full-height scrolling workbench panels, the assembled MK5i reference and cutaway zoom, wire tracing, automatic routing and Undo on an imported project with a distant bend, the overview tilt, scroll response and reduced-motion setting, the phone curriculum menu and progress table, practice options at four widths, theme changes with motor controls preserved, lesson resumption, course completion, first-visit onboarding, replay and highlighted controls across all 15 simulator walkthroughs. Includes fourteen axe accessibility scans targeting WCAG 2.0/2.1 A and AA rules. |
| Production build | Passed. The static directory is approximately 4.8 MB on disk, including offline assets and equation fonts. Rolldown emits an informational warning about a dependency’s React compiler directive. |
| Responsive inspection | On December 12, 2026, checked 26 routes, including all 15 simulators, at 1366, 1280, 1024, 768, 390 and 375 px across dark and light themes. No document-level horizontal overflow or uncaught page errors were observed. Reviewed the four-module wiring project at 1366 × 768. |

Chrome checks the preview’s device and wire IDs against the starter project, verifies square wheel spacing, opens the Full robot example and all 15 simulator tools in one browser session and checks recovery after temporary and persistent asset download failures. Other coverage includes creating a circuit from scratch, drag-and-select terminal wiring, named saves and JSON round trips, safe meter modes, open-breaker repair, Pigeon discovery, original PDP fuses and CAN jumper, dual-bus frame demand and recovery, controller commissioning, network cable and vision diagnosis, hardware keyboard inspection, bookmark persistence, progress export/import, mastery after an earlier miss, model-based capstone repair, migration, layout export and reading a previously unopened lesson offline. The default four-corner SDS MK5i geometry check traces all 67 displayed connections against component names and unrelated hardware. Browser tests exercise dragging a wire through a component, grabbing it again inside the component, obstacle movement, undo, reload and automatic route reset. Tests also cover drag visibility in both views, contact alignment at quarter turns, dragging a plate in both views, wheel-to-encoder alignment through four orientations, reconnecting Ethernet and the signal light, and restoring a wired MK5i. The fourteen automated accessibility scans cover the three policy pages, overview, Systemcore inspector, a lesson, both wiring views, practice, the light-theme mobile menu, network bench in both themes, video library and harness inspection lesson. Offline coverage includes searching the downloaded video catalog and opening a previously unvisited inspection guide. Browser tests exercise 21 socket centers plus the CONF button, status display and compute label with a mouse and emulated touch. Physical devices, screen-reader sessions and a hosted Vercel deployment remain unverified.

### December 12 visual review

At 1366 × 768, the [wire layout checks](SIMULATION_MODELS.md#workbench-wire-layouts) covered both views of the complete MK5i robot. Selecting the front-left drive motor isolated six connections, then the CAN filter isolated four. The review included the new MK5i assembly render and plate, CANcoder cover, Talon FX motor cap, PDH, battery, radio, breaker, signal light and Pigeon markings at close range. The library and inspector filled the canvas row at desktop widths from 921 to 1440 px and scrolled independently. The stacked tablet and phone layouts retained their height limits. Board spacing changed only on the starter. Edited drafts retain their saved placement and bends.

The desktop header spans the work area. The overview and inspector use [Limelight STEP geometry](HARDWARE.md#systemcore-enclosure-and-controls). The wiring bench opens directly at `/simulators/wiring?view=realistic` without overwriting a saved view preference. The realistic view uses continuous wire jackets and the updated distribution hub, controller, sensors, motors and module plates. The inspection run covered the complete starter project at six widths, component close-ups, the offline controller asset and undo after switching away from a direct view link.

## Verification and research

The source registry contains 54 dated records with claim, organization, revision, season and verification scope. Additional direct links accompany specialized models. FIRST’s 2027 main-controller announcement is separate from historical 2026 TU22 checks. Alpha/Beta software, cable documentation and production announcements have different evidentiary scope. The rules page evaluates only the encoded checks. The [technical source review](SOURCES.md), [hardware profiles](HARDWARE.md), [model equations](SIMULATION_MODELS.md) and [specialized bench documentation](docs/simulator-labs.md) describe which values come from manufacturers and which were selected for training.

The public team site returned a certificate-chain error in Chrome and the direct TLS check. The visual comparison used the compiled homepage and original CSS and font from the team’s local website checkout. Wireframe uses the team’s color system, Space Grotesk and rectangular primary actions alongside original technical diagrams. Comparison with the currently deployed homepage remains pending. Desktop, tablet and phone captures and the local reference are available in the [screenshot collection](docs/research/screenshots). See [BRAND.md](BRAND.md).

## Milestone review and remaining work

| Milestone | Implemented and verified locally | Remaining evidence or scope |
| --- | --- | --- |
| 1 · Research and planning | Source registry, typed contracts, season boundaries, technical and brand review, local foundation commit | Compare with the live team homepage after TLS is repaired. Review new production documentation when published. |
| 2 · Foundation | Responsive routed shell, topics, search and filters, local state, baseline accessibility and both themes | Run assistive-technology sessions with students and mentors. |
| 3 · Core simulation | DC nodal model, probe measurements, per-conductor resistance, load flow, CAN topology/termination, identity checks and protection estimates | Bench-correlate voltage and current results, add thermal trip/reclose history and measured mechanism transients. |
| 4 · Interactive tools | Editable wiring and instruments, motors, Smart I/O, harnesses, logs and bus timing | Extend the shared graph to additional signal and network media. Expand physical fault and protocol detail where verified. |
| 5 · Systemcore | Five modeled buses, separate logical power and signal roles, diagram hotspots, version-specific setup and recovery | Confirm production mounting tolerances, pinout, input thresholds, bias and termination assumptions with production-revision evidence. |
| 6 · Troubleshooting | Sixteen seeded circuit case families, four wired-network cases, measurement capture, safe procedure and repair grading | Add motor phase-loss and additional physical sensor and combined fault cases. |
| 7 · Curriculum | All twelve subject units, optional foundations, three independent cases per skill and practical assessments | Pilot duration and difficulty with students, observe transfer to real inspection and review grading with mentors. |
| 8 · Legacy migration | Two roboRIO profiles, original CTRE PDP and REV PDH, electrical comparison, isolated migration bench and before/after documents | Extend distribution and peripheral coverage to PDP 2.0 and CANivore. |
| 9 · Applied engineering | Panel planning, layout and wiring exports, printable worksheet, MK5i selection, full-scale project, checks and competency record | Validate detailed mounting, obstacle routing, service loops, sensor commissioning, field networking and physical workmanship on a robot. |
| 10 · QA and deployment | Automated model, assessment and Chrome browser tests, static production build, routes, offline operation and Vercel configuration | Physical device, Safari/Firefox and Windows-native QA, hosted-preview verification and mentor sign-off remain open. |

The DC solver uses static equivalent loads, nominal copper properties and a single Thévenin source. Breaker estimates apply over the documented curve subset. Wire heat is dissipated power. CAN traffic and error exercises use simplified, disclosed timing and fault counters. They omit bit-accurate arbitration and physical signal integrity. Harness drawings teach selected inspection and mating-view concepts. Production Systemcore mounting and cavity assignments, all-port CAN FD limits, unsupported Kraken X80 parameters and a complete 2027 electrical ruleset remain unverified. The implementation does not include a native CANivore bridge, field radio RF, routed IP, image processing, packet capture, firmware flashing, official vendor GUI emulation or physical robot control.

## Repository and deployment

The initial architecture and contracts were committed before delegation. Three native implementation agents were assigned GPT-6.2 Sol with High reasoning for the electrical models, learning content, and simulator UI. The primary runtime did not expose a control for selecting or independently confirming the requested Astra/Extra High configuration. No public repository, deployment, DNS change or team website change was made.

Use the exact commands below from the project root with Node 24 LTS and Chrome installed:

```sh
npm ci
npm run dev
```

To verify and serve the distributable build:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run preview
```

The browser suite uses the project’s local production preview on port 4173, starting it when needed. To publish when authorized, push the repository to the team’s Git host, import it into Vercel, select **Vite**, use the repository root, install with `npm ci`, build with `npm run build` and publish `dist`. No environment variables or external database are required. Verify a deep link, offline installation and a saved/loaded project on a Vercel preview before promoting it or assigning a domain. See [README.md](README.md).
