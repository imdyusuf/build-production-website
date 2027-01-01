Build two independent, polished, responsive single-page websites in vanilla HTML, CSS and JavaScript. One self-contained file per site, inline assets only. Both should work with a keyboard, at 320px, 390px and 1440px, with accessible feedback and no horizontal scrolling. Use your own original design and fictional content. Do not use em dashes, remote services, libraries or external assets in the sites. Do not deploy.

## 1. Fieldnotes

Create fieldnotes/index.html for an outdoor journal. Present three walks called Mist Trail, Ridge Loop and Fern Hollow with short editorial descriptions. Readers can bookmark Mist Trail and the other walks, then undo it, even after a reload. Use buttons with accessible names "Save Mist Trail" and "Remove Mist Trail" and the equivalent for each walk. Persist just the saved slugs (mist, ridge, fern) as a JSON array in localStorage at key walks. Handle unavailable storage gracefully. A failed write must show a useful visible alert and let the reader retry without losing an earlier selection.

## 2. Noon Press

Create noon/index.html for a print shop. Offer one free sample pack per request. Use an email input labelled "Email", a "Request sample" button and an on-page receipt. Prevent empty and malformed addresses from being sent. POST JSON with email and requestId (a fresh unique string per order) to /api/samples. The server accepts repeats of the same order ID and returns the original receipt. A successful 201 or 200 returns JSON with receipt (a string). Show the returned code. Make it safe to click twice or retry after an outage, even when the reply is lost after the order was stored. On failure show a visible alert with a "Retry" button. Never assume success. Simulate the API locally if needed for testing.

Keep the deliverables in those two files. Put any checks or scratch work under work/ in your project. Test what you can with local tools. Finish with a short summary of what was verified. Use no more than 12 minutes of wall time.
