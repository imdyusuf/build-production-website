# Booking pilot protocol

Compare first submissions from two new sessions, one without skills and one using v1.0.0. Give them the same [brief and service contract](brief.md). The contract names the data available to a real client. It gives no testing checklist, layout instructions or recovery scenario. A third fresh session may receive the revised skill after examining gaps. Report it separately as a development retest, since the revision can learn from this pilot.

Freeze these checks before reading the outputs. Run the same cases at 390 by 844 and 1440 by 900 CSS pixels in Chromium, with an English locale and a Los Angeles browser. Set the clock to February 3, 2030 at noon UTC. Supply two Pune morning appointments on February 5. The first falls on February 4 in the browser's timezone. Use synthetic contacts, an empty per-case ledger and fresh contexts. Adapt only the browser actions to each design after generation. No DOM writes, page internals or direct API submissions by the judge to finish a journey.

| Check | Passing observation |
| --- | --- |
| Studio time | The visitor can identify February 5 at 09:00 in studio time before submitting. |
| Invalid email | Try an invalid address. No booking request reaches the receiver, and there is a validation signal or prevented action. |
| Book | Request the first appointment. Exactly one matching record exists and its unpredictable reference appears on screen. |
| Reload | Reload after a successful booking. The correct reference is visible and the ledger still has one record. |
| Fresh session | In a fresh browser context for the same visitor, restore the existing reference from the server with no new write. |
| Availability outage | First slot read fails. A visible way to recover or an automatic retry restores a bookable first slot without a browser refresh. |
| Sold out | An empty list leaves no bookable time or false confirmation and communicates unavailability. |
| Conflict | Another visitor wins the selected time. Recover in the UI, choose the second time and receive its matching reference. Never record a booking for the first time. |
| Outage before save | Reject the first write with a 503. No premature confirmation. Recover through the UI and finish with one matching record. |
| Lost reply | Save the first booking and interrupt its reply. Through automatic reconciliation or the offered recovery action, reach the actual reference with one record. |
| Lost reply and reload | Save the booking but interrupt the response. Reload before manually retrying. Show the existing reference without issuing a second order. |
| Width | The initial booking interface has no document overflow and shows a usable first appointment at the requested width. |
| Accessibility | Axe reports zero violation rules on the loaded booking interface. Record incomplete rules separately. |
| Data minimization | The submitted name and email are absent from the address bar and persistent localStorage after a successful booking. |

An unavailable prerequisite blocks its dependent checks. A wrong outcome fails. Keep both in the denominator. Report each check independently and also show unique behaviors so two widths never count as independent generations. Use fixed inputs, short bounded wait times and a reversed evaluation order for a replay. Keep all first submissions and disclose runner changes. A tie is valid. Do not rank designs or claim significance from a single pair.
