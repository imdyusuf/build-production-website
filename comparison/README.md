# With and without Build Production Website

Can a reader recover a bookmark after storage fills up? Can a print shop show the original receipt when a response goes missing? This pilot gave two fresh coding sessions [the same brief](brief.md), then tested both submissions with the same Playwright code.

[Compare screenshots and inspect each check](https://imdyusuf.github.io/build-production-website/compare/) · [Scoring plan](plan.md) · [Raw observations](pilot/results.json)

## Pilot results

| Area | Without | With v1.0.0 |
| --- | ---: | ---: |
| Functionality | 18/18 | 18/18 |
| Recovery | 18/18 | 18/18 |
| Accessibility | 24/24 | 24/24 |
| Responsiveness | 12/12 | 12/12 |

Both submissions passed every check, including recovery after a lost order response. The reversed evaluation reproduced all 144 statuses. Axe left contrast for manual review in 12 of 18 scans without the skill and 14 of 18 with it. These flags indicate uncertainty about contrast. The brief explicitly specified recovery behavior, so this pilot does not test whether the skill helps an agent discover unstated requirements.

Each column represents one generation session. The same two pages per session were exercised at 320, 390 and 1440 CSS pixels. A new width or a second evaluation reuses the same code. The results describe these four files only. They cannot establish that a workflow generally helps, hurts or has no effect.

| Site | Without the skill | With v1.0.0 |
| --- | --- | --- |
| Trail journal | [Fieldnotes](pilot/without/fieldnotes/index.html) | [Fieldnotes](pilot/with/fieldnotes/index.html) |
| Print shop | [Noon Press](pilot/without/noon/index.html) | [Noon Press](pilot/with/noon/index.html) |

## Replay the submitted sites

From a checkout of this repository, use Node.js 24 and the locked dependencies. No model account or API key is needed. The browser exercises a simulated service on a test origin. Opening an HTML file directly will not provide the print shop API.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run compare
node comparison/verify.mjs artifacts/comparison.json
```

- Set `CHROMIUM_PATH` to use an existing Chromium executable. The pilot used Playwright 1.62.1, Chromium 158.0.8127.0 and axe-core 4.14.1.
- Add `-- --screens` to save initial screenshots under `artifacts/comparison/`. Add `-- --reverse` to exchange evaluation order and write `artifacts/comparison-reverse.json`. Pass both JSON paths to the verifier to compare statuses against the published observations.
- A successful comparison command means the evaluation completed. Read each status. A failed site check is a measurement. Missing files, an incomplete pair or a harness error stop the command. The verifier checks input hashes and all 144 statuses, allowing environment metadata and incomplete axe rules to vary.
- `npm run test:comparison` exercises the judge against small controls, then checks the published record against the committed files. The controls include false success, duplicate orders and a pointer-only action. They never contribute to pilot scores.

## Generate a fresh pair

1. Create two clean, unrelated project roots. Use the same model release, reasoning setting, available tools, dependency versions, time allowance and network policy. Avoid inherited chat, global skill instructions, shared memory and prior solutions. Randomize which condition runs first or run them concurrently in isolated workspaces.
2. Copy [brief.md](brief.md) byte for byte into each root. Supply Node, Playwright, axe-core and the browser in both. Make only the tagged [skill directory](https://github.com/imdyusuf/build-production-website/tree/v1.0.0/skills/build-production-website) available as extra guidance to the second session. Keep the judge, results and other submission out of both contexts.
3. Use the [session instructions](pilot/README.md). Archive the first submission in each condition. Keep the two site directories intact. Keep any missing or timed-out generation in a run log, including its reason. Never substitute a better attempt or silently omit an incomplete pair.
4. Review generated HTML and scripts before running them in a disposable, isolated environment without credentials. Request interception is a test fixture. It provides no security isolation. The comparison accepts trusted HTML, never runs a candidate server or build script, and uses synthetic data.
5. Supply the project roots below. Preserve the output for each pair before the next command overwrites it. Record model, generation settings, failures and deviations alongside the JSON. Treat differences between matched pairs as the unit of analysis. Keep ties.

```sh
npm run compare -- --without ../plain --with ../guided --screens
```

Each root needs `fieldnotes/index.html` and `noon/index.html`. Custom results go to `artifacts/comparison-local.json`. Repeat with independent generations and briefs before drawing broader conclusions. Running the command again only measures replay consistency.

## Inspect the judge

[run.mjs](run.mjs) records the SHA-256 digest of each input, the brief, the plan and the evaluator. It alternates which output runs first and never sends a condition label to the page. [browser.mjs](browser.mjs) supplies isolated contexts, a receipt ledger, keyboard navigation, axe scans and layout probes. [checks.mjs](checks.mjs) tests each journey. [test.mjs](test.mjs) tests the judge.

Each check is pass, fail or blocked. A blocked follow-up means its required state was unavailable. The error-message check looks for visible English feedback using live regions and text cues. Inspect ambiguous cases manually. The layout probe checks document width and control centers. It can miss subtle clipping, long translations and animation issues. Keyboard activation and automated scans cover only part of accessibility. These tests do not score design, engineering effort, field performance or production readiness.
