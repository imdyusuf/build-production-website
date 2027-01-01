# Performance, accessibility and release evidence

## Decide what matters before testing

List representative templates, critical actions, screen widths and accessibility states. Choose budgets from the user's targets, actual baseline, audience and hosting limits. Record the reason for each. For public sites with no baseline, start with the Web Vitals reference points below. Treat byte ceilings and Lighthouse scores as explicit project decisions. Keep the plan fixed during evaluation. Record and explain any justified change.

## Run locally

Use an isolated production preview with synthetic data, local substitutes for integrations and anonymous routes. Never launch these audits on a production account. Page scripts, dependencies and interaction modules must be trusted. The Playwright pass tries to block outside requests. Lighthouse launches a separate browser that can contact third parties. Isolate those calls before testing. Lighthouse loads the route repeatedly.

Use the project's existing test tools where possible. For the bundled runner, use a trusted test workspace and a compatible Node release. One tested setup used Node 24, Playwright with Chromium, `axe-core@4.14.1` and `web-vitals@6.2.3`. Optional mobile Lighthouse runs used `lighthouse@13.9.1` and `chrome-launcher@1.2.3`. Resolve them from the working directory. Install missing tools in a separate disposable workspace if allowed. Use a compatible Chromium executable via `CHROMIUM_PATH` if needed. Keep test dependencies, data and private output outside the published site.

If `preview-unreachable` appears, confirm the port and run the preview and audit in the same execution context. Wait for an HTTP response before opening the test browser.

Set `SKILL_DIR` as in [release checks](release.md). Substitute the actual revision, absolute paths, visible readiness selector and route. The first example measures page load. The second also measures an interaction, evaluates budgets, inventories browser assets and runs a separate mobile Lighthouse profile.

```sh
node "$SKILL_DIR/scripts/audit-quality.mjs" http://127.0.0.1:4173 / --revision build-27 --width 1440
node "$SKILL_DIR/scripts/audit-quality.mjs" http://127.0.0.1:4173 / --revision build-27 --width 390 --ready "main h1" --assets ./dist --limits ./limits.json --interaction ./details.mjs --lighthouse --runs 3 > mobile.json
```

For a standalone static build in `./dist`, this POSIX example keeps the server and test together. Use a free port and a trusted directory containing only the intended public files. For a server-rendered app, substitute its actual production server. This local file server cannot verify your deployment host's headers or routing.

```sh
(
  set -eu
  python3 -m http.server 4173 --bind 127.0.0.1 --directory ./dist >/dev/null 2>&1 &
  preview=$!
  trap 'kill "$preview" 2>/dev/null || true' EXIT
  origin=http://127.0.0.1:4173
  attempt=0
  until curl -fsS "$origin/" >/dev/null 2>&1
  do
    kill -0 "$preview"
    attempt=$((attempt+1))
    test "$attempt" -lt 50 || exit 2
    sleep 0.2
  done
  kill -0 "$preview"
  node "$SKILL_DIR/scripts/audit-quality.mjs" "$origin" / --revision build-27 --assets ./dist
)
```

Write a small project-owned module for a safe real interaction. Review it before executing. The example expects a disclosure as the first tab stop on the same URL. Adapt the focus sequence to the real page. Check visible focus, reverse navigation and return focus separately. Use the full [journey checks](journeys.md) for navigation, transactions and recovery.

```js
export async function interact({ page }) {
  const button = page.getByRole('button', { name: 'Details' })
  await page.keyboard.press('Tab')
  if (!await button.evaluate(el => el === document.activeElement)) {
    throw Error('Details did not receive keyboard focus')
  }
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'Paperback' }).waitFor()
}
```

Use a flat JSON object for `limits.json`. This example is illustrative. Only require INP for an interactive path. A missing measurement for any requested budget blocks that check. Without limits, the tool reports measurements and checks for execution and accessibility failures. A completed measurement alone establishes no performance target.

```json
{
  "lcpMs": 2500,
  "cls": 0.1,
  "inpMs": 200,
  "jsGzipBytes": 300000,
  "maxChunkGzipBytes": 150000,
  "cssGzipBytes": 50000,
  "maxImageBytes": 450000,
  "oversizedImages": 0,
  "performance": 90,
  "accessibility": 100
}
```

## Read the results and repair the cause

- **Lab measurements.** `vitals` contains observed LCP and CLS and, when available, INP during one visit at the requested CSS width with device pixel ratio 1. It includes the test instrumentation. Repeat noisy results with the same build, content and conditions. Check page weight, loading priorities, long tasks, image space and font swaps. Compare equivalent visits. A blank INP means no measurement. Use actual keyboard or pointer input and wait for a visible result. Never substitute total blocking time for INP.
- **Field data.** Report field data separately. Evaluate the 75th percentile of real visits for mobile and desktop independently when authorized data exists. Good reference points are LCP at most 2,500 ms, INP at most 200 ms and CLS at most 0.1. Record the population and time window. Keep unknown field performance explicit. Never add analytics or send user data just to get a score. See [Web Vitals](https://web.dev/articles/vitals) and [INP](https://web.dev/articles/inp).
- **Lighthouse.** `--lighthouse` collects 3 cold mobile navigations by default. `--runs` accepts 1, 3 or 5. Compare each sample and the median per measure. `performance` and `accessibility` are minimum median category scores out of 100. All other budgets are upper limits. `--width` only controls the Playwright visit. Lighthouse does not execute the interaction. Investigate warnings and missing scores. See [Lighthouse scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- **Build output.** Point `--assets` at the correct release's browser files. It sums individual gzip level 9 estimates for emitted JS and CSS, counts lazy chunks, tracks the largest JS file after compression and the largest image file on disk. Inline content, source maps, server bundles outside the folder, external resources and actual wire compression require separate checks. Compare a cold network trace to find what the first route downloads. Reduce a proven cost by splitting an optional feature, removing duplicate code or serving responsive media. Remeasure.
- **Images.** On the initial view, check broken and unloaded images, width and height hints and images with intrinsic dimensions over twice their displayed dimensions on both axes. This is a heuristic. Confirm cropping, density, CSS sizing, SVG, art direction and aspect ratio before editing. Scroll through lazy content and test CSS backgrounds separately. Preserve meaningful alternatives, provide suitable `srcset` and `sizes`, and avoid lazy loading the main visible image.
- **Accessibility.** The runner uses axe-core WCAG A and AA tags on the main document before and after the action. Inspect rule IDs, counts and incomplete results. Locate each affected element locally. Review frames, keyboard order, focus return, labels, contrast in every state, status announcements, motion, zoom and screen reader behavior. Fix the source and repeat affected cases. Automated checks cover a subset of accessibility requirements. See [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing) and [W3C evaluation guidance](https://www.w3.org/WAI/test-evaluate/tools/selecting/).
- **Reporting.** Record failures, blocked checks and review items even if the overall score is high. Keep reports private. The automated check count is scoped to that command. Reconcile the full launch checklist separately.

## Score the agreed release plan

Define one unique ID for each required outcome. Save a project-owned `release-plan.json` before running tests. Expand the example to match the actual launch report, including build checks, visual review, accessibility, content, privacy, integrations, deployment and rollback where applicable. Use each required journey ID and width. Native checks can use review rows with recorded evidence.

```json
[
  {"id":"mobile","kind":"audit","route":"/","width":390,"interaction":true,"assets":true,"lighthouseRuns":3,"limits":{"inpMs":200,"accessibility":100}},
  {"id":"save-phone","kind":"journey","journey":"save","width":390},
  {"id":"keyboard","kind":"review"}
]
```

Prefer [generated journey requirements](short-briefs.md#turn-expectations-into-a-plan) for critical paths. They include the required observation names and a fingerprint of the journey ID, route, browser time zone and expected values. Keep these rows intact in your release plan. Missing fields or a changed fingerprint block the check. Legacy journey rows like the minimal example above only check the journey ID, width and phase evidence. Neither format authenticates the source of the observations.

Merge [visual requirements](visual-regression.md) from the approved capture before testing. Supply the comparison report for the current revision. A recording cannot satisfy a comparison. Missing or duplicated views, a changed reference or a mismatched pixel allowance block approval.

Provide the original quality JSON and journey JSON for the same revision, plus any reviews in this format. Use `passed`, `failed` or `blocked`. The example stays blocked until someone performs the check. For a pass give a real observation or a pointer to its evidence.

```json
{"scope":"release-review","revision":"build-27","results":[{"id":"keyboard","status":"blocked","evidence":"Focus order still needs verification."}]}
```

```sh
node "$SKILL_DIR/scripts/score-release.mjs" --revision build-27 --plan release-plan.json mobile.json journeys.json reviews.json
```

Report **passed requirements / total required** with failures and blockers listed. The scorer checks revision, route, width, requested coverage and planned limits. Each journey needs both success and recovery. Supply one current result per requirement. Stale reports are counted and excluded. Missing or ambiguous evidence blocks a pass. A failure takes precedence over a blocker. Resolve any manual review findings and verify evidence contents independently. The scorer trusts supplied identifiers and review statements. It cannot verify the preview revision, detect omitted requirements or authorize deployment.

Both commands exit 0 for passed checks, 1 for failed or blocked results, and 2 for a setup error. A local pass leaves live behavior and field data unverified. Use `node "$SKILL_DIR/scripts/test-quality.mjs"` to run the bundled regression tests independently of the website.
