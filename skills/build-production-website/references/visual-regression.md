# Compare two builds

Use this workflow for repeat releases and intentional redesigns of a trusted local preview. Keep screenshots, reports and baselines private. Use synthetic data, the same Chromium version, platform, fonts, fixtures and content. Run from a project with [Playwright installed](release.md). Use a normal local HTTP server. The checker restricts browser requests to the preview origin and closes WebSockets. It does not isolate untrusted code.

## Choose what must stay stable

Save a reviewed plan as `views.json`. Give each distinct route or state a unique lowercase ID. Make `ready` a selector that only appears when that view is usable. Name critical elements with unique CSS selectors in `anchors`. List pairs whose bounding boxes must stay separate. Omit intentional overlays from those pairs.

```json
[
  {
    "id": "workshop",
    "route": "/",
    "ready": "fieldset:enabled",
    "widths": [320, 390, 768, 1440],
    "anchors": {"schedule": "fieldset", "action": "form button"},
    "separate": [["schedule", "action"]],
    "maxDiffPixels": 0
  }
]
```

Only `id` and `route` are required. Defaults match these widths, with the body as the readiness selector, no named elements and zero changed pixels allowed. Add breakpoint neighbors. Use plain local paths without query strings or fragments. Use a new private directory for every run. Replace the sample build IDs and origins.

## Capture the approved release once

```sh
node "$SKILL_DIR/scripts/check-visual.mjs" http://127.0.0.1:4173 --plan views.json --revision version-1 --record ../reference-v1
```

Open `review.html` at full size, inspect the page against the brief and review the layout before accepting it. Only a clean recording writes `manifest.json` and `requirements.json`. Preserve the entire folder together. Merge the reviewed requirements into the [release plan](quality.md#score-the-agreed-release-plan) before comparing. The reference binds the baseline image, view settings, element positions, revision and rendering environment.

## Check the next build

```sh
node "$SKILL_DIR/scripts/check-visual.mjs" http://127.0.0.1:4174 --plan views.json --revision version-2 --baseline ../reference-v1 --out ../compare-v2
node "$SKILL_DIR/scripts/score-release.mjs" --revision version-2 --plan ../reference-v1/requirements.json ../compare-v2/report.json
```

The second command scores just the visual requirements. For the full release, supply the merged plan and all relevant reports. Exit 0 means clean, 1 means failed or blocked, and 2 means invalid setup. Inspect the comparison directory even on exit 1.

- Open `review.html` beside the full-page PNG files. Pink shows changed pixels. Read the issue list and inspect the affected area at actual size. Coordinates in `report.json` are measured from the top left.
- The default pixel comparison is exact. Set a small absolute `maxDiffPixels` only for observed rendering noise. A changed full-page size, horizontal overflow, a covered control, an absent or ambiguous anchor, an anchor edge position or size change over one CSS pixel, or an overlap in a declared pair still fails.
- Missing, edited or incompatible references, incomplete scans, unstable screenshots, resource errors and readiness timeouts block a pass. Check the server and assets, then rerun. Never auto-approve a candidate after failure. When design changes are intentional, review them first and record the approved revision in a fresh directory. Keep the old baseline for rollback.

## Scope and interactive states

Each width uses a fresh context at 1x scale, a height of 844 below 700 px or 960 otherwise, UTC, US English, light mode and reduced motion. Wait for fonts and images, including lazy assets. The checker looks for two matching captures 120 ms apart, allowing up to four samples. Freeze dates, variable copy and live data in the test fixture. Documents above 16 million pixels or 16,384 pixels high need smaller representative routes.

For a state such as an open menu, import `runVisual` from [the checker](../scripts/check-visual.mjs) in a trusted project test. Pass the same `prepare` callback in both runs. It executes after navigation, before the ready selector. Keep the route unchanged and set a state-specific ready selector. Use separate views and stable IDs for each state.

```js
const prepare = async (page, view) => {
  if (view.id.startsWith('menu-open-')) await page.getByRole('button', { name: 'Menu' }).click()
}
await runVisual({ origin, plan, revision, baseline, out, prepare })
```

A settled screenshot checks differences across builds. Measure movement during page load separately with [CLS](quality.md). Keep the [manual review](visual-checks.md), including keyboard navigation, zoom, sticky elements, scroll states, other browser engines and actual devices. Bounding boxes alone cannot judge the design.
