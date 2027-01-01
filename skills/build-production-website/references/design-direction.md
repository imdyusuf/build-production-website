# Art direction for a specific product

## Start with evidence

Read the user's references, content, existing components and brand constraints. Identify the actual audience, object of attention, main decision and what would make that decision easy. Preserve a supplied design system. For a redesign, record a before view at the same data, route and width and list the problems to fix. Avoid restyling unrelated screens.

For a new identity, consider two concrete compositions internally. Choose one by comparing task clarity, brand fit, asset quality, readability and narrow-screen behavior. Keep it a small decision in a small project. Do not pause to ask about routine colors or fonts.

Write a working design brief in a few lines. Keep it in working notes unless a shared design document will benefit the project.

- **Purpose.** What should a first-time visitor understand and be able to do on the first screen?
- **Identity.** Which subject-specific image, typographic treatment, data view or interaction carries the product's character? Would it still belong here with the logo removed?
- **Composition.** Identify the focal element, reading path, primary action and supporting evidence. Name what to edit out.
- **Adaptation.** Describe how hierarchy, navigation, content and controls change at narrow widths, with long text and under reduced motion.
- **Verification.** List an observable outcome for each major choice. For example, the next available date stays readable beside the booking action on the narrowest supported phone.

Use the [design planner](design-planner.md) for a repeatable starting point. Select the task per route and vary composition with visitor intent. Reuse the approved type and color roles across related pages.

## Choose the composition from the task

Treat these as starting points. Never import the same homepage structure into every project.

| Situation | Build around | Phone transformation | Evidence of quality |
| --- | --- | --- | --- |
| Cultural program | A typographic poster or commissioned artwork tied to a dated program | Put date, venue and ticket action beside a deliberate crop | Opening the next event takes one clear action |
| Product or retail | Actual product detail, variants, true price and an anchored decision area | Preserve the useful crop and selected variant near the action | Price, availability and selected state agree |
| Local service | Concrete deliverable, service area, availability and trustworthy work samples | Reduce the first decision to the next practical step | A visitor can check fit and start an inquiry |
| Operations | Live queue, exception state, owner and next action in a dense aligned workspace | Preserve record identity and status, move secondary fields into disclosure | The same record remains identifiable when filtered and expanded |
| Publishing or docs | The question answered, readable text rhythm, navigation and a useful example | Make the outline reachable without displacing the answer | A deep link reveals the correct heading and its context |

Prefer meaningful media or a purposeful interactive object. When suitable photography is unavailable, use authored illustrations, typography, diagrams or product previews that convey the subject. Keep decorative art clear of text and primary controls. Remove content-free decoration, unsupported trust badges, repeated calls to action and metrics without a source. Check that secondary routes retain the same visual language.

## Translate the direction into a system

1. Start with existing tokens. Add semantic roles for surfaces, primary and secondary ink, lines, action, focus, danger and success. Document foreground and background pairings. Distinguish brand color from interaction and status where they conflict. Test actual light and dark surfaces if both are required.
2. Assign type roles by content. Give the display role one deliberate characteristic. Check the body at reading size, headings at awkward line breaks, labels beside inputs and numerals in aligned columns. Use tabular figures for changing values. Verify font availability, fallbacks, loading shifts, currency and local script coverage. Avoid viewport-only font sizing.
3. Choose a consistent spacing rhythm, maximum measure and aligned edges. Use spacing to convey grouping. Let the main object occupy the space its task deserves. Prefer intrinsic grids and flexible tracks. Set breakpoints where content or control groups collide. Inspect one pixel either side of important breakpoints.
4. Define the smallest component set that repeats. For each interactive component cover resting, hover, press, keyboard focus, selected, disabled, busy, validation and recovery as applicable. Include an observable non-color cue. Keep component behavior consistent across routes.
5. Test long and short content, missing media, large numbers, slow data, zoom and the on-screen keyboard. Keep critical actions reachable. Preserve a usable order in the DOM. When a table needs horizontal scrolling, contain it locally, label its region and preserve key context.

## Motion must explain a change

Describe the trigger, changed state and final focus. Use a fast press response for direct manipulation and a short transition for a change of context. Reuse a few duration and easing tokens. Keep the resting state fully usable if scripts or animation fail. Avoid continuous movement by default, scroll interception, long entrances and motion that blocks input. Permit interruption and reversal. Clean up timers and event handlers.

For reduced motion, remove non-essential transforms, parallax, autoplay and animated scrolling. Retain immediate, legible state feedback. Check a keyboard interaction and rapid repeated input in both motion modes. Keep application logic independent of animation completion.

## Critique, fix, verify

Review the first viewport, full page and at least one changed state at phone and desktop widths. Use [visual checks](visual-checks.md). Inspect screenshots yourself. Compare the chosen focal point, hierarchy, line breaks, density, image crop, controls, alignment and motion against the brief. Keep an issue list with the route, state, width and intended result. Address blocked tasks first. Correct shared causes at the component or token level. Recheck adjacent pages and capture the same view after meaningful changes.

Reject a design that only works with ideal content. If brand cues feel interchangeable, replace one generic section with something native to the product, then reassess which action the viewer notices first. Do not assign a numerical beauty score.
