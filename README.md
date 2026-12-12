# Wireframe 8029

A browser-based FRC electrical training workspace for Team 8029, Steel Bronco Robotics. Start in the first Systemcore lesson, then open the wiring workbench to disconnect a conductor, predict the effect and verify it with the virtual meter.

## Run locally

Install a current Node.js 24 LTS or newer with npm. In the project directory run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Progress and projects live in that browser profile under the current site origin. Desktop Chrome is recommended for the wiring canvas. Lessons and assessments also work on narrow screens.

## Verify and build

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
npm run preview
```

The browser suite uses installed Google Chrome and launches a local production preview on port 4173. Install Chrome if needed, or install Playwright Chromium with `npx playwright install chromium` and set `PLAYWRIGHT_CHANNEL=chromium` in your shell. Build before running the browser suite. The distributable site is in dist.

## Vercel

When authorized to publish, create an empty GitHub repository called wireframe-8029. Add it as the origin remote and push the main branch. In Vercel select Add New Project, import that repository, use the Vite framework preset, root directory at the repository root, install command `npm ci`, build command `npm run build` and output directory `dist`. Leave environment variables empty. The SPA rewrite in vercel.json preserves nested lesson and simulator links on refresh.

Use a feature branch to generate a preview. Test a nested lesson, a simulator and persistence before promoting a deployment. To assign an authorized domain, add it under Project Settings → Domains and install the DNS record Vercel gives the team domain administrator. A Vercel project, domain binding and public deployment were outside this local build.

Shared links use the square wF8029 logo in the initial HTML. The build uses the production hostname from [Vercel’s system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables), falling back to the deployment hostname. On another host, set `SITE_URL` to the site's public HTTPS origin in the build environment so preview crawlers get an absolute image URL.

## Project guides

See ARCHITECTURE.md for contracts, CURRICULUM.md for instruction and assessment, SIMULATION_MODELS.md for equations, HARDWARE.md and SOURCES.md for verified scope, BRAND.md for visual evidence, and IMPLEMENTATION_STATUS.md for tested features and remaining work. CONTRIBUTING.md describes extension and verification steps.

## Offline use

In the production build, open Settings and choose **Download for offline training**. The download includes the lessons, local technical reference summaries, fonts, diagrams and simulation code. The browser installs a service worker after the download completes. The external source documents require connectivity. In Settings, check for updates and apply the new build when ready to reload. An offline workspace uses the last successfully downloaded revision. Use the browser’s install action on a supported browser.

## Explore the workbenches

Start at Learn for the Systemcore architecture lesson. In the wiring workbench, use **Project actions → New empty project** to build a circuit yourself, or **Load legacy CTRE PDP robot** to explore the original distribution panel and a roboRIO. The virtual multimeter and CAN inspector follow the same draft. The separate Ethernet and vision lab has four repair cases with evidence capture. Open the competition robot assessment for a four-module robot with its own saved project.
