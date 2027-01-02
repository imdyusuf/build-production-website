# Benchmark protocol

Use the [test setup](install.md#browser-checks) first. Run the commands from the distribution root. They start their own ephemeral loopback servers, use disposable records and close them when finished. Keep test output out of public directories.

## Does the skill change the outcome?

[Replay the paired pilot](../comparison/README.md) with `npm run compare`. Two fresh coding sessions received the same two-site brief. Follow the [scoring plan](../comparison/plan.md) and inspect the [browser observations](../comparison/pilot/results.json). The fixed examples below test the tools themselves and stay outside the paired results.

## Does a short brief change the result?

[The booking pilot](../comparison/booking/README.md) uses two sentences of business requirements and an API reference. Both original submissions passed the 14 behaviors at 390 and 1440 CSS pixels. The development preview is reported separately. Use `npm run compare:booking -- --verify` to replay all three.

## Can a weaker test pass the release gate?

Run `npm run proof:plan` in the v1.1.0 checkout. An isolated server saves the reservation and Playwright interrupts the reply. The first report checks only the banner. The second checks the server count, the interrupted response and the restored reservation after reload. The older release format accepts the first report. A [reviewed journey plan](../skills/build-production-website/references/short-briefs.md) blocks it and accepts the second. The planner cannot authenticate supplied measurements or detect intent omitted from a plan. Review the test itself.

## Can the release check detect visual changes?

Run `npm run proof:visual` after installing Playwright. [See the screenshots](https://imdyusuf.github.io/build-production-website/visual/) or inspect the [test driver](../tools/proof-visual.mjs) and [view plan](../tools/visual/views.json). The approved [HTML](../tools/visual/reference/index.html), [CSS](../tools/visual/reference/style.css) and [JavaScript](../tools/visual/reference/app.js) come from the [v1.0.0 workshop](https://github.com/imdyusuf/build-production-website/tree/v1.0.0/examples/press). The driver verifies their hashes and serves them with an empty schedule of reservations. A second local server runs the current example. Rendering both in the same environment reduces differences across platforms and installed fonts.

The current page must pass at all four widths. An isolated second pass adds one deliberate CSS change per width after navigation. The reference and example files remain untouched.

| Width | Deliberate change | Expected finding |
| ---: | --- | --- |
| 320 | Force a 380 px form | Horizontal overflow |
| 390 | Move the button up 48 px | Schedule and button overlap |
| 768 | Move the heading left 18 px | Heading position changed |
| 1440 | Change the booking button background | Pixel changes with stable geometry |

The sample permits 32 changed pixels per capture after repeated runs showed eight pixels of variation on a rounded border. Default plans use zero. The independent geometry checks remain active even inside that allowance. Pixel counts may vary with Chromium and fonts. This proof checks four specific changes. It cannot estimate detection rates for other sites or establish accessibility.

Every run creates a fresh `artifacts/visual-*` folder. Open `current/review.html` and `changed/review.html` to inspect the comparisons. See the [reference workflow](../skills/build-production-website/references/visual-regression.md) before updating any baseline. Keep reference changes distinct from candidate fixes.

## Version 1.0.0 results

The local build `8f0c6d9884bf90b0` passed all six requirements with Chromium 158.0.8127.0. Each score below is the median of three mobile Lighthouse 13.9.1 loads on a local server. Run `npm run audit:examples` to repeat the experiment.

| Example | Performance | Accessibility | Largest contentful paint |
| --- | ---: | ---: | ---: |
| Overprint Studio | 99/100 | 100/100 | 765 ms |
| Margin | 99/100 | 100/100 | 766 ms |

These scores cover two example routes in one lab environment. They cannot establish field performance or accessibility conformance. The [three TypeScript showcases](../showcases/README.md#verification) have separate tests and measurements.

## 1. Can a false confirmation pass?

Run `npm run proof`. This is a deliberately controlled experiment with one faulty fixture and one working fixture.

| Observation | Cosmetic | Working |
| --- | ---: | ---: |
| Issues at initial page load | 0 | 0 |
| Label after click | Confirmed | Confirmed |
| Records counted by the server | 0 | 1 |
| Confirmed after hard reload | No | Yes |
| Successful and recovery scenarios accepted | 0 of 2 | 2 of 2 |

A third run omits the test module and must report two blocked scenarios. The working fixture retains data only for the lifetime of its server. The [demo source](../skills/build-production-website/scripts/demo-booking.mjs) contains the assertions.

## 2. Do real examples recover?

Run `npm run benchmark`. The [harness](../tools/benchmark.mjs) compiles the reading list through the npm build step and generates an identifier from the files served. The plan covers two visitor tasks at 390 and 1440 CSS pixels. The harness also checks page identity with JavaScript enabled and disabled, the two linking routes and a missing resource.

| Task | Independent observation | Deliberate failure |
| --- | --- | --- |
| Reserve, refresh and cancel | Inspect the number of reservations in the demo server | Return 503 once on a reservation request, verify zero new records and retry |
| Save, filter, refresh and remove | Check the storage entry and verify that focus returns to Saved only after removing the last note | Reject one storage write, verify the entry is absent and retry |

The last-seat test runs two independent browser contexts against one fresh server. Both choose the morning session before either submits. One POST returns 201 and the other 409. Repeating the winner's request returns 200. Exactly one reservation must exist. This verifies the example's single-process behavior only.

Expected outcome is four passed requirements, each containing success and recovery. The four HTML comparisons and the last-seat assertion must also pass for the command to finish successfully. Inspect `artifacts/benchmark.json` for the actual revision, browser and results.

## 3. Can the visitor use the changed state?

Run `npm run audit:examples` to repeat the benchmark with two additional audit requirements. Inspect `artifacts/audit.json`. The test measures browser LCP, CLS and INP during a single visit to each example at 390 CSS pixels. The example ceilings are 2,500 ms, 0.1 and 200 ms respectively. Axe checks the initial and changed views. A separate Lighthouse profile loads each route three times and reports individual measurements and medians. Lighthouse category scores are recorded for comparison. The example does not set a category score threshold.

Expect six required results if the environment and the builds satisfy the checks. Investigate any failed, blocked or incomplete result. Capture repeated measurements on the same hardware and include the browser version. These lab checks cannot establish real visitor performance, full accessibility or launch readiness.

## 4. Can the tools catch their own regressions?

`npm run test:frameworks` covers 25 checks for project detection and HTML delivery. `npm run test:quality` covers 31 checks for budgets, accessibility, form receipts and release evidence. The [contact form test](../skills/build-production-website/references/journeys.md#contact-form-receipts) uses a local receiver that discards the submitted text. It verifies that invalid input and an outage leave zero receipts and that a retry creates exactly one. `npm test` runs both suites, the package checks, the proof and the standard benchmark. A manual CI dispatch adds the Lighthouse series. The ordinary CI run avoids timing-based performance comparisons.

The examples test specific browser behaviors. They do not measure how often an agent can build an arbitrary site, establish a ranking between frameworks or validate a real booking system.
