# Visual review workflow

## Run against a trusted local preview

Use a representative public route with synthetic data. Read [release checks](release.md) for Playwright setup. Set `SKILL_DIR` to the absolute path of this skill. Use a new private output directory outside the published site. For example, run the following from the project folder after replacing the route, port and directory.

```sh
node "$SKILL_DIR/scripts/check-site.mjs" http://127.0.0.1:4173 / --visual --screenshots ../review-first
```

The default widths are 320, 390, 768 and 1440 CSS pixels. Adjust `--widths` to reproduce a bug or test breakpoint neighbors. For asynchronous pages pass `--ready` with a selector that proves the relevant content has appeared. Inspect the JSON even on exit 0. Open `review.html` inside the new directory to compare first views and full pages. Keep the adjacent PNG files alongside that index. Omit `--screenshots` to receive JSON without saving images. Use a new directory for the next run.

For changes across releases, use the [visual regression workflow](visual-regression.md) to compare the same route and state against an approved baseline.

## Interpret findings

- **Covered control.** The center and four surrounding pointer samples hit the same unrelated element. The check fails. Reproduce the issue on the target page, inspect hit area, stacking and sticky positioning, then check actual keyboard and pointer use. Confirm composite controls and intentional overlays manually.
- **Text clipping or truncation.** Inspect text ranges against clipping ancestors. Review ellipsis and line clamping for lost meaning. Try wrapping, a flexible track, a deliberate shorter label or more space. Keep intentional disclosure when it works. Avoid concealing overflow or shrinking text across the page.
- **Small target or obstructed center.** Check effective hit area, adjacent space, labels and whether the control is reachable. Keep inline links in context. A small bounding box alone does not establish a violation.
- **Low contrast.** The tool estimates sRGB contrast for direct text on simple opaque backgrounds. Validate actual foreground and background pairs, including focus, hover and disabled states. Check skipped text on photos, gradients, overlays and complex surfaces by hand. Confirm font weight and size. See [contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [pointer sizing exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- **Reduced motion.** Long or looping motion that remains active when reduced motion is requested needs review. Preserve information with instantaneous changes or a static state. Exercise the same path using default motion separately.

Only the covered-control finding adds a blocking error to the page check. Other visual findings are review prompts. Fix each confirmed defect. Record why any remaining finding is acceptable. Inspect the reported coordinates and structure paths in the captured state. If the review ran out of capacity, split the check across smaller states.

## Inspect beyond the first screen

Import `inspectVisual` from `scripts/visual-review.mjs` into a trusted local Playwright harness and call `await inspectVisual(page)` after scrolling, opening a menu, expanding a row, changing a variant or showing an error. Inspect the default motion path as well as reduced motion. Capture first and last focus positions with the keyboard. Use native project tools to cover additional engines, iframes, shadow DOM, canvas, authenticated states and real device input.

The scan is a snapshot of the main document or active modal. It checks at most 8,000 elements and reports up to 100 findings per state. It samples pointer hits only on controls that fit inside the viewport. Resource coverage, legibility, brand fit, content quality and accessibility still require judgment. Do not assign a visual pass from a clean script run alone.

## Close the review

Compare screenshots at readable scale against the brief, using the same content, route, viewport, browser and interaction state. Name one intended focal point and verify the first scan leads to it. Check spacing, type fallback, rests between sections, image focal points, default and error states, sticky elements on scroll, and the primary action at large text sizes. Fix the shared cause of reproducible failures, then rerun the affected widths and interaction tests. Record meaningful before and after evidence without exposing private content. Report gaps when a browser or asset is unavailable.
