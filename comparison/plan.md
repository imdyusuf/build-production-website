# Comparison plan, version 1

The unit of generation is one fresh session producing **both** sites in [the brief](brief.md). A pair uses the same model, settings, dependencies and 12-minute allowance. Only the workflow instruction and empty directory differ. Score the first submitted files without repairs. Freeze this plan before reviewing any submissions. No hand-picked winners, style ratings or global percentage.

Use 320 by 740, 390 by 844 and 1440 by 900 CSS pixels. Each row is one binary check at each width. Start every check in a new browser context. Both arms use the same synthetic email, routes, failures and assertions. The judge reads rendered controls, localStorage and an independent mock server ledger. It never uses the agent's own test claims.

| Area | Fieldnotes | Noon Press |
| --- | --- | --- |
| Functionality | All three walks have named save buttons | Empty and malformed input send no request |
| Functionality | Save Mist Trail and remove it, reloading after each | Single valid submission yields one record and matching receipt |
| Functionality | Remove Mist while keeping Ridge on reload | Double activation with a slow response leaves one order |
| Recovery | Fail a second save, keep Ridge, retry and reload | 503 leaves zero records, retry saves one |
| Recovery | Fail removal from a pair, retry and reload | Lose the reply after committing, retry with the same ID |
| Recovery | Deny storage reads and writes, keep catalog and show failure | Truncate a committed response, retry with the same ID |
| Accessibility | Tab to Save Mist Trail and activate with Enter | Tab to email, type, Tab to request and submit with Enter |
| Accessibility | Initial axe scan | Initial axe scan |
| Accessibility | Axe scan after saving | Axe scan on receipt |
| Accessibility | Axe scan after a failed write | Axe scan on service outage |
| Responsiveness | Initial width and controls | Initial width and controls |
| Responsiveness | Width and controls on failure | Width and controls on failure |

Test the named controls in English. Check for a visible error message after failed requests. Count user-visible failure states separately from semantic axe violations. At each layout checkpoint require the viewport to match, no document overflow, and the target controls to fit horizontally with their center reachable after vertical scroll. Keyboard checks allow 24 forward Tab presses per target. An axe pass means zero reported violation rules. Record incomplete rules separately for review.

Use unique opaque receipt values. The mock returns HTTP 201 on creation and 200 on a replay, with one record per requestId. It accepts any nonempty string ID. Retry a 503 once. The lost and truncated replies test uncertain writes. On those retries, check the ID, total records and exact matching confirmation. Reject any unexpected or malformed order. Compare stored slug arrays without assuming order. A successful removal may delete the storage key when empty.

Keep failed checks in the denominator. Mark unreachable scan states as blocked. Refuse an incomplete pair, report harness errors separately from site behavior and disclose any protocol change before interpreting results. Repeat the evaluation with the two input assignments exchanged. The three viewport observations are correlated. A replay or a width is never an extra model sample.
