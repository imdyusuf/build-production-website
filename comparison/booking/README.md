# A short brief for an appointment site

> Build a professional appointment booking website for Daymark, my bicycle repair studio in Pune. Customers should be able to book a free 30-minute tune-up online.

The [complete brief](brief.md) also supplies the existing API contract. It leaves validation, service failures, browser time zones and returning visits to the implementer. The [scoring plan](plan.md) was written before either original submission was opened.

[Inspect the browser evidence](https://imdyusuf.github.io/build-production-website/compare/booking/) · [Download the record](results.json) · [Previous pilot](../README.md)

## Result

| Original comparison | Passed at 390 px | Passed at 1440 px | Behaviors passing both |
| --- | ---: | ---: | ---: |
| [Without skills](submissions/without.html) | 14/14 | 14/14 | 14/14 |
| [With v1.0.0](submissions/released.html) | 14/14 | 14/14 | 14/14 |

Both builds handled the most consequential failure. The service saved an appointment but the browser lost the reply. Each site looked up the current appointment and displayed the reference from the service. The service still had one record. When the first appointment was taken, each site let the customer book the other time.

The result is a tie. The contract itself exposes a current-booking lookup, a conflict status and an optional replay key. A short brief with that contract may already give a strong coding model enough information. This single pair cannot establish a general advantage or equivalence. The two widths repeat the same code, and an axe scan is only an automated screen. Review incomplete contrast rules manually.

## Separate development retest

The [revised site](submissions/revised.html) passed all 14 behaviors at both widths. A second run reproduced all 28 statuses.

The revised skill adds [guidance for short briefs](../../skills/build-production-website/references/short-briefs.md) and a planner for verifiable journeys. A third session got that revision after work on this pilot had begun. It is a development check on a known task. Keep it separate from the original pair.

## Replay the measurements

Run from the repository root with Node 24. Use a disposable test workspace and review generated pages before running them. The harness directs browser requests to local fixtures. It does not protect against arbitrary code.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run compare:booking -- --verify --screens
npm run compare:booking -- --verify --reverse
```

Set `CHROMIUM_PATH` if needed. The command loads the three archived files and exercises each one in Chromium with fresh contexts. Use `--pair` or `--retest` to limit the run. Inspect the JSON under `artifacts/`. A completed evaluation records failures and blockers as data. With `--verify`, changed inputs or different statuses cause a nonzero exit. The original and reversed runs agreed on all reported statuses. Heights were 844 and 900 CSS pixels. The replay needs no model or API key.

[Browser checks](judge.mjs) use [a synthetic, session-scoped service](service.mjs). Cases have isolated appointment records. Server events retain request type, response status and slot label only. A lost reply is injected after saving. The first service error occurs before saving. Reference codes vary on every run and are checked in memory. The service is for tests only. None of these examples connects to a live scheduling system.

For different UI designs, the [plain](submissions/without.mjs), [v1.0.0](submissions/released.mjs) and [preview](submissions/revised.mjs) adapters choose visible controls. They do not change the pages. A multistep form uses Continue. The single-screen form can submit directly. The same judge runs after those navigation differences. The browser waits 350 ms after an action and up to 2.2 seconds for controls. The test checks a fixed February date, English labels, the visible confirmation reference and the synthetic ledger. It does not simulate physical devices or real network durations.

## Repeat the generation

The original pair used fresh Codex sessions with the same inherited GPT-6 configuration, no conversation history, separate directories on a shared machine, local Node and the same Playwright and axe-core dependencies. Workflow isolation relied on instructions. The 7-minute budget was a prompt instruction. The environment resumed after the two original pages had been written. Both saved HTML files were complete, with timestamps inside that allowance. We used them unchanged and ran the independent checks after resuming. The exact model snapshot and seeds were unavailable.

To repeat, create independent empty projects, copy the same brief and supply the dependencies outside the project roots. Keep earlier submissions, evaluator files and other instructions out of context. Replace bracketed values in this common message.

> Implement the customer request in [project]/brief.md. Make reasonable decisions independently. Deliver one self-contained index.html using vanilla JavaScript, CSS and original inline artwork, with no external assets, em dashes or build step. No changes to the service, deployments, other agents, external services or publication. Use only this project directory for files and scratch work (put tests under work/). Node 24, Playwright and axe-core are available from your project, with CHROMIUM_PATH=[browser] (set it yourself). [Workflow] Use up to 7 minutes wall time and stop once done. Start now, then report what you checked and any gaps.

- **Without skills** uses “Use your own default workflow without any skills.”
- **With the skill** uses “Use $build-production-website from [skill directory]/SKILL.md and its bundled files as your workflow.” Use the [v1.0.0 tree](https://github.com/imdyusuf/build-production-website/tree/v1.0.0/skills/build-production-website) for this condition. The preview retest used the development tree in this checkout.

Archive the first output from each condition, including any incomplete attempts. In an isolated checkout, adapt the submission controls to the new designs, keeping the scoring rules fixed. Run without `--verify` to measure new files. Record all deviations and compare paired generations across several independent briefs. Avoid drawing broad conclusions from this task alone.
