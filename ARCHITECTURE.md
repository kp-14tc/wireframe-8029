# Wireframe 8029 architecture

React Router serves a static Vite SPA. Features share contracts in src/types/contracts.ts. Use millivolts only for display conversions. Numerical models use volts, amps, ohms and meters. Terminal addresses use deviceId:terminalId. Graph state is serializable and versioned. Simulator results and assessment feedback are derived from inputs.

## Implementation boundaries

- Engine owns src/engine, src/hardware, model tests and model documentation. Public API in src/engine/index.ts exports makeProject(architecture?, preset?: 'reference'|'empty'), makeDevice(kind, id, x, y), terminals(device, architecture), simulate(project), measure(project, mode: 'voltage'|'resistance'|'continuity', red, black): {value:number|null; unit:string; note:string}, and architectureLabels.
- Simulator UI owns src/features/simulators and src/styles/simulators.css, default export SimulatorPage, route /simulators/:tool, and default TroubleshootingPage for /troubleshooting. Tools wiring, power, can, meter and others. Use project API directly.
- Learning owns src/content and src/features/learning, src/styles/learning.css, curriculum/source documentation and assessment tests. It exports named units, lessons, sources from src/content/index.ts and LearnPage, PracticePage, ProgressPage, ReferencePage from src/features/learning/index.tsx. Routes /learn, /learn/:lessonId, /practice, /progress, /reference. Record assessment evidence using src/app/storage.ts.
- Integration owns application chrome, overview, simulator directory, persistence, styling tokens, build and end-to-end checks. Defaults to Systemcore. Central persistence exports readStored<T>(key,fallback), writeStored<T>(key,value), recordAttempt(attempt), useAttempts(). Namespaced and versioned. Route components take no props.
- All features use var(--bg), --panel, --panel2, --text, --muted, --line, --accent, --accentText and --mono. Use .page, .eyebrow, .panel, .btn and .btn.primary for shared presentation.

Numerical acceptance: solve positive and return conductor paths independently, voltage sag from I×R, derive CAN membership and termination from both conductors, reject live resistance measurement, report unverified hardware assumptions and distinguish simulated function from legality. Grading must use actual responses or model state. Use only inspected primary sources and clearly mark educational approximations. Local site source is read-only.

## Implemented data flow

The electrical project is the shared input to the wiring, power, CAN, meter, and log views. Inspectors and accessible endpoint selectors edit the same data as the canvas. Undo/redo changes the project, and computed findings and readings update from it. Import validates device IDs, terminal references, field ranges, and supported project versions. The assessment, migration, and general workbench use independent draft and save keys so a repair cannot overwrite a learner’s general project.

The terminal definitions and controller profiles are in `src/hardware/profiles.ts` and `src/engine/model.ts`. The engine separates the DC network, connectivity, CAN discovery, and season rules. Controller configuration, Ethernet/vision troubleshooting and packet timing run separate state models for their respective labs. The Ethernet lab derives reachability from powered endpoints, individual occupied ports, intact cables and addressing. Scenario grading, layout analysis, documentation generation, and capstone acceptance operate on project data. Lesson and assessment data use stable identifiers across question forms and progress exports.

Browser state is namespaced under `wireframe8029.v1.`. Profiles and progress require no account. When storage writes fail, the UI reports session-only operation. Use JSON exports to move projects and assessment records across origins or devices. The production build pre-generates an offline manifest, with opt-in service worker installation from Settings. Browser routes and bundled assets are served from the site root.

## Verification entry points

Model and assessment checks run under Vitest. Playwright starts the built Vite preview and uses a real Chromium browser. Rendered screenshot evidence is in `docs/research/screenshots`. The deployment configuration publishes the static `dist` directory and sends navigation requests to the application entry point. The external source documents continue to use their publishers’ origins.
