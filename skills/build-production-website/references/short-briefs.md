# Building from a short brief

A visitor who asks to book a service expects a real appointment, at the advertised time, even if the network drops. Work backward from that promise. Keep this reasoning proportional to the product.

## Before building

1. Write one sentence covering who acts, what changes, where it is recorded and how the visitor can tell. Distinguish supplied facts, reversible assumptions and missing business decisions.
2. Read the actual service contract or inspect the data owner. Identify what the client may verify independently. For a brochure, test destinations. For a transaction, trace the write and the next read.
3. Pick the highest-cost plausible failure. Include the first load, a changed state, an interruption and the visitor's next visit. Convert relevant cases into observations before writing the UI.
4. Proceed with neutral, reversible defaults. Ask only when a decision materially changes scope, cost or the meaning of success. Avoid inventing prices, opening hours, commitments, policies, identity systems or endpoints. Keep unconfigured services visibly unavailable.

## Which expectations follow from the task?

| Visitor intent | Check beyond the happy path | Boundary |
| --- | --- | --- |
| Reserve scarce inventory | Schedule unavailable versus empty, conflict with another buyer, interrupted save, fresh session on the same account | Show times and dates in the service's zone with an explicit label. Trust server availability. Never promise cancellation unless supported. |
| Submit a request | Invalid input, service outage, one accepted receipt after retry | Test an isolated receiver with synthetic data. Acknowledgement need not imply delivery. |
| Save a selection | Reload, remove one of two items, denied or full storage, retry | Respect the chosen persistence scope. Browser-only settings should not imply cross-device sync. |
| Explore a catalog | A deep link, no results, reset, back navigation | Preserve meaningful URL state where sharing matters. Skip unrelated purchase features. |

For transactions, distinguish a **rejection before commit** (no record) from an **interrupted reply after commit** (one record may already exist). In the latter case, retrieve the authoritative state. Confirm only a matching booking. If safe replay is supported, reuse the same operation key for an unchanged request and generate a new one for a changed choice. If the outcome remains unknown, help the visitor check it without blindly submitting again.

Where the service supports it, test a reload while the write is unresolved and a new browser context with the same test identity but no local data. Keep contact details out of URLs and persistent local storage. Test time-sensitive flows with an instant that falls on different calendar days for the business and the browser. Include a daylight saving change when the service zone observes one.

## Turn expectations into a plan

Use native tests or start with these examples in a private test directory. The planner prints JSON. Pick `booking`, `inquiry`, `collection` or `catalog`, then review every assumption. Only add requirements that follow from the product. Replace or split rows to fit the service. Use a browser time zone that differs from the venue for a cross-date check. Omit the option for the browser default.

```sh
node "$SKILL_DIR/scripts/plan-journeys.mjs" --profile booking --route /appointments --timezone America/Los_Angeles > journeys-draft.json
```

Save the reviewed plan as `journeys.json`. Before implementing the tests, generate its release requirements and merge the rows into the agreed release plan. Keep the original plan for comparison. Use a new output file to preserve prior work.

```sh
node "$SKILL_DIR/scripts/plan-journeys.mjs" --from journeys.json --widths 390,1440 > journey-requirements.json
```

Implement [project-owned tests](journeys.md#verify-a-project) for each success and recovery case. Measure real values at each width. The generated files contain expectations only. A plan, a passing label or a mock response alone cannot verify an integration. Record unavailable evidence as blocked. Use [release scoring](quality.md#score-the-agreed-release-plan) with the reviewed requirements. When requirements legitimately change, explain the change, review the plan again and rerun the affected checks.
