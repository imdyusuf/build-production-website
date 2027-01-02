# Build Production Website

[![Site checks](https://github.com/imdyusuf/build-production-website/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/imdyusuf/build-production-website/actions/workflows/ci.yml)
[![Install count on skills.sh](https://skills.sh/b/imdyusuf/build-production-website)](https://skills.sh/imdyusuf/build-production-website)

[Website](https://imdyusuf.github.io/build-production-website/) · [Watch 27 seconds](https://imdyusuf.github.io/build-production-website/watch/) · [Try the demo](https://imdyusuf.github.io/build-production-website/#demo) · [Design lab](https://imdyusuf.github.io/build-production-website/design/) · [Component kit](https://imdyusuf.github.io/build-production-website/components/) · [Showcases](showcases/README.md) · [Installation guide](docs/install.md) · [Benchmarks](docs/benchmarks.md) · [Contribute](CONTRIBUTING.md) · [v1.0.0](https://github.com/imdyusuf/build-production-website/releases/tag/v1.0.0)

Build a responsive JavaScript or TypeScript website with **Codex, Claude Code or Cursor**. This open-source frontend skill takes a brief through design, implementation and Playwright tests. It checks whether a booking survives a reload and whether a failed submission can be retried without creating a duplicate.

## Install the skill

Install [v1.0.0](CHANGELOG.md#100) in your project or [download just the skill](docs/install.md#install-just-the-skill-from-a-zip). Codex and Cursor share a single copy.

[Inspect the skill and audits on skills.sh](https://skills.sh/imdyusuf/build-production-website/build-production-website) or [copy a starter prompt](https://imdyusuf.github.io/build-production-website/#install). Choose one command and run it in your project with Node.js 24, npm and Git.

**Codex**

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a codex
```

**Claude Code**

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a claude-code
```

**Cursor**

```sh
npx skills add imdyusuf/build-production-website@v1.0.0 --skill build-production-website -a cursor
```

Start a new chat in the same project. Mention `$build-production-website` in Codex or select `/build-production-website` in Claude Code or Cursor. Then add this brief.

> Build a print workshop site in TypeScript. Show the schedule without JavaScript. Let visitors reserve a seat, recover if the class fills up and find their confirmation after refresh. Test mobile and keyboard use. Show me what still blocks launch. Do not publish.

See the [installation guide](docs/install.md) for project paths, discovery checks, a manual install and browser setup.

## Did the booking stick?

<a href="https://imdyusuf.github.io/build-production-website/#demo">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/booking-proof.svg">
    <img src="docs/booking-demo.gif" alt="After a failed save and retry, both pages say Confirmed. Only the page with a saved record keeps the booking after reload." width="1200">
  </picture>
</a>

[Watch the demo and read the transcript](https://imdyusuf.github.io/build-production-website/watch/), [try it yourself](https://imdyusuf.github.io/build-production-website/#demo) or [view the static comparison](docs/booking-proof.svg). The demo uses temporary storage in your tab. The test below checks a record on a local server.

## What changes with the skill?

Two fresh coding sessions built the same trail journal and print shop. We checked both submissions at three widths, rejected bookmark writes and dropped a server response after saving an order.

Both submissions passed all 72 checks. This pilot found no advantage for either workflow on these detailed requirements. Some contrast checks still require manual review.

[Compare the screenshots and results](https://imdyusuf.github.io/build-production-website/compare/) · [Replay the pilot or test your own pair](comparison/README.md)

### What if the brief leaves out failure handling?

A shorter [bike studio booking brief](comparison/booking/brief.md) supplied the service contract and left recovery to the engineer. Both submissions passed 14 behaviors at two widths. [View the browser evidence](https://imdyusuf.github.io/build-production-website/compare/booking/) or [replay the original pair](comparison/booking/README.md). The development preview has a separate retest.

### Try the v1.1 release candidate

The [journey planner](skills/build-production-website/references/short-briefs.md) on `main` turns a short brief into a reviewable test plan. For critical flows it binds the release check to the agreed route, browser time zone and expected observations. Try it in a fresh project. The stable commands above still install v1.0.0.

```sh
npx skills add imdyusuf/build-production-website#main --skill build-production-website -a codex
```

In a local checkout with browser dependencies installed, run `npm run proof:plan`. The test service saves a seat and drops the reply. A report checking only the banner passes the legacy rule. The reviewed plan blocks it until the test verifies the saved record and the restored confirmation.

### What can I reuse?

[Open the component kit](https://imdyusuf.github.io/build-production-website/components/). Switch billing periods, sort a table, or try a failed form submission and retry. Turn on **Phone** to try the menu with a keyboard. Each example uses the files installed by the command above.

The [integration guide](skills/build-production-website/references/components.md) covers navigation, forms, tables, dialogs, pricing and responsive layouts. Copy only what you need. The JavaScript module ships with TypeScript declarations and uses native browser controls. Connect a real receiver before enabling a form.

### How should the page change for a returning visitor?

[Try the design lab](https://imdyusuf.github.io/build-production-website/design/). Select a festival workshop and switch to **Act first**. The schedule moves above the poster and your choice stays open. Explore five examples, try a brand color, then export the brief, design plan or CSS variables.

Use the [design planner](skills/build-production-website/references/design-planner.md) on `main` with JavaScript or TypeScript. It accepts a structured brief, proposes a composition for each screen size and checks five color pairs. Use the included [festival brief](design/brief.json) to try it without additional dependencies.

```sh
node skills/build-production-website/scripts/plan-design.mjs --brief design/brief.json --css
```

### Would a layout regression stop a release?

[Inspect four visual changes](https://imdyusuf.github.io/build-production-website/visual/) or run `npm run proof:visual` in the checkout. The same Chromium environment renders the v1.0.0 workshop and the current page. The proof then introduces a wide form, an overlapping booking button, a shifted heading and a color change. Each should fail at its assigned width.

Use the [visual comparison guide](skills/build-production-website/references/visual-regression.md) to record your own approved page and compare a new build. It saves a local HTML review, full-page differences and JSON for the release check. Keep the baseline private and review changes before replacing it.

## Built with the skill

| [Alba Studio](https://imdyusuf.github.io/build-production-website/showcases/studio/) | [Form Archive](https://imdyusuf.github.io/build-production-website/showcases/objects/) | [Cadence](https://imdyusuf.github.io/build-production-website/showcases/desk/) |
| --- | --- | --- |
| [![Pottery workshop booking](showcases/screens/studio.webp)](https://imdyusuf.github.io/build-production-website/showcases/studio/) | [![Six design objects](showcases/screens/objects.webp)](https://imdyusuf.github.io/build-production-website/showcases/objects/) | [![Project budget dashboard](showcases/screens/desk.webp)](https://imdyusuf.github.io/build-production-website/showcases/desk/) |
| Next.js + TypeScript | Astro + TypeScript | React + TypeScript |
| Reserve and cancel a seat | Share a filtered collection | Add a project and update the charts |

The public demos use fictional data and browser storage. The [showcase guide](showcases/README.md) includes the briefs, source, phone views and a local server for testing competing bookings and team permissions.

## Run the server test locally

To reproduce the test, run these commands from a clone of this repository with Node.js 24 and npm. The test starts two temporary booking sites. One changes a label and the other saves a reservation.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run proof
```

Look for `cosmetic` with two failed scenarios and `working` with two passed scenarios. The command exits successfully only when it detects the false confirmation, accepts the real one and blocks missing tests. No external service or account is needed for the demo.

## Run both examples

```sh
npm run demo
```

Open [Overprint Studio](http://127.0.0.1:4173/) or [Margin](http://127.0.0.1:4173/margin/) while the server is running. Change `PORT` if required.

| Example | What to try | What the automated tests verify |
| --- | --- | --- |
| [Overprint Studio](examples/press/index.html) · JavaScript | Select a time, book it, reload and cancel. Try the same seat in a second browser profile. | A failed request leaves no record. Two clients competing for the last seat get one success and one conflict. A repeated request creates no duplicate. |
| [Margin](examples/margin/app.ts) · TypeScript | Save a note, filter the list, reload and remove the note. | A rejected storage write gives a retry. The saved ID and filtered view survive reload. Removing the last saved note returns keyboard focus to the filter and the note stays removed after reload. |

These are local demonstrations. Reservations live in memory until the server restarts. Saved notes stay in the current browser profile and origin. The server binds to loopback only.

## Verify a build

| Command | Coverage |
| --- | --- |
| `npm run check` | Skill metadata, skills.sh listing configuration, local links, syntax, copy rules, workflow settings and an isolated installation |
| `npm run test:agents` | Project installs for Codex, Claude Code and Cursor, file comparisons, stack detection, removal and overwrite protection |
| `npm run compare:booking -- --verify` | Replay the short brief and compare each result with the published observations |
| `npm run demo:components` | Try the six interactive examples at the printed local address |
| `npm run build:components` | Build the static gallery in `artifacts/components/` from the installed patterns |
| `npm run test:components` | Check types, keyboard and form behavior, cleanup, responsive layouts and accessibility |
| `npm run demo:design` | Open the five interactive design examples locally |
| `npm run test:design` | Check type definitions, design decisions, palette conflicts, browser layouts and exports |
| `npm run proof:visual` | Compare the print workshop with the frozen release and detect four CSS changes |
| `npm run test:visual` | Check reference integrity, geometry, comparison output and release decisions |
| `npm run proof:plan` | Compare banner-only evidence with independent storage and reload observations |
| `npm run compare` | Replay the paired pilot with 72 checks per condition |
| `npm run benchmark` | Both sites at 390 and 1440 CSS pixels, four rendering comparisons, eight journey scenarios and a last-seat race |
| `npm run audit:examples` | The benchmark plus an interaction audit and three mobile Lighthouse loads per site |
| `npm test` | Package checks, 9 installation tests, 56 framework and quality tests, the booking proof, the benchmark, 10 comparison tests, 14 planning and booking tests, 7 visual tests, 8 design tests, 11 component tests, the release evidence and visual demos, and input verification |

See [benchmark protocol](docs/benchmarks.md) for expected results and limitations. Browser checks run in a trusted test workspace. Use `CHROMIUM_PATH` to point to a compatible installed Chromium if necessary.

## Inside the skill

- **Project discovery.** Read the existing stack, package manager, routing and rendering choices. [Choose an architecture](skills/build-production-website/references/architecture.md) for a new build.
- **Frontend implementation.** Follow the [JavaScript and TypeScript guide](skills/build-production-website/references/javascript-typescript.md) and the relevant conventions for [React and Next.js](skills/build-production-website/references/react-next.md), [Angular](skills/build-production-website/references/angular.md), [Vue and Nuxt](skills/build-production-website/references/vue-nuxt.md), or [Svelte, SvelteKit and Astro](skills/build-production-website/references/svelte-astro.md).
- **Design and interaction.** Choose a [visual direction](skills/build-production-website/references/design-direction.md). Review [screens and states](skills/build-production-website/references/visual-checks.md) and [test visitor outcomes](skills/build-production-website/references/journeys.md).
- **Release evidence.** Evaluate [performance and accessibility](skills/build-production-website/references/quality.md). Use a [launch report](skills/build-production-website/assets/launch-report.md) to identify failed or missing checks for the current build.

The skill includes a project-wide writing convention that excludes em dashes. Keep original user records and external contracts intact.

## Contribute

New to the project? [Browse good first issues](https://github.com/imdyusuf/build-production-website/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22). Each includes a starting file, a small change and a way to check it. A failing example with a reproducible command is especially useful. Read [Contributing](CONTRIBUTING.md), [Security](SECURITY.md), the [MIT license](LICENSE) and the [release notes](CHANGELOG.md).
