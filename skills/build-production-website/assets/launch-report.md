# [Site name] launch report

**Status** [Blocked, Locally verified, Preview verified, Ready to deploy or Live verified]

[Describe the main visitor outcome, revision tested, environment and any immediate launch blocker. Remove all instructions and unused rows.]

## Scope and assumptions

[Audience, routes, target package, installed framework and runtime versions, language, rendering model per route, intended host, confirmed content, scope boundaries and material assumptions.]

## Journey evidence

List every required ID from the original scope. Mark missing or stale results as blocked. Never infer a successful action from a page-load check.

| ID and route | Revision | Successful action and independent observation | Failure and recovery | Evidence and status |
| --- | --- | --- | --- | --- |
| [Primary task] | [Build ID] | [Observed result] | [Failure and retry result] | [Command or artifact, status] |

## Unstated requirements

[Which expectations followed from the visitor’s task? Cite the contract or business rule. Explain the highest-impact interruption tested, any assumptions and the remaining product decisions.]

## Visual review

[Record the first decision a visitor makes, the alternative composition considered, the reason for the chosen layout and what changed on mobile. Include verified text and background pairs.]

[Summarize the design intent and the main action. Include a meaningful state change. Check default and reduced motion where applicable.]

[For repeat releases, identify the approved reference and pixel allowance. Link private comparisons and record the decision for each changed view.]

| Route, state and width | Evidence | Problem and action | Retest or remaining gap |
| --- | --- | --- | --- |
| [View] | [Private artifact or direct observation] | [Verified defect or justified exception] | [Result] |

## Verification

| Area | Command or method | Result and limitation |
| --- | --- | --- |
| Clean install and production build | | |
| Source and template types, lint, unit and integration tests | | |
| HTML and client rendering, first interaction and diagnostics | | |
| Navigation, reload and missing routes | | |
| Browser engines, viewports and visual review | | |
| Keyboard and accessibility | | |
| Content, punctuation and metadata | | |
| Data integrity and integrations | | |
| Performance and privacy | | |
| Target runtime and release checks | | |

## Performance and accessibility evidence

| Route, state, width and revision | Measurement and target | Result, repair and retest |
| --- | --- | --- |
| Local LCP, CLS and interaction INP | | |
| Lighthouse mobile profile, samples and medians | | |
| Client JS, CSS and image budgets | | |
| Accessibility before and after input, manual checks | | |
| Real visitor data, population and dates if available | | |

## Release requirements

[Passed count / total required for this revision. Name each failure, missing result and unresolved review item. Keep field data gaps and deployment status explicit.]

## Run and release

- **Local setup** [Runtime, install, run and preview commands]
- **Configuration** [Names only, separate public and secret settings]
- **Artifact** [Build command, output or entry point and tested revision]
- **Release scope** [Site, environment, target, explicit authorization and any automatic publishing trigger]
- **Verify** [Smoke checks and monitoring]
- **Roll back** [Known good release and data compatibility]

## Outstanding work

[List each unresolved issue, impact, responsible party and exact verification needed. State explicitly whether anything has been published.]
