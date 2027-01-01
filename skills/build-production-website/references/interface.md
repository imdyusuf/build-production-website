# Interface and content

## Make a design choice before generating components

Extract the visual hierarchy, imagery, content density, type, spacing, motion and interaction patterns from supplied references. Use the user's own assets when available. Without references, name a direction internally and let it shape the page. Choose the first screen based on what a visitor came to do.

| Visitor goal | Prioritize on entry | Primary interaction |
| --- | --- | --- |
| Find a class | Dates, availability, price and location | Choose an available time |
| Hire a studio | A specific capability, selected work and clear contact path | Open a case study or send an inquiry |
| Buy a product | Product photography, relevant attributes and true pricing | Choose a variant, then add it to a cart |
| Manage a workflow | Useful data, clear status, exceptions and relevant actions | Find the record and complete the task |
| Learn from documentation | Search, navigation, useful headings and first working example | Reach the relevant section |

Build for the actual product. A dashboard should start with work a user can perform. Use cards only when items form distinct units. Avoid interchangeable hero sections, decorative metrics, repeated icon grids and excessive visual effects.

## Build the visual system

- Define colors by role, readable type, line lengths, spacing, grid, image ratios and focus styles. Use CSS custom properties or existing tokens. Match the brand throughout the page, including forms, empty states and footer.
- Use a real content hierarchy. Prefer specific copy and action verbs. Avoid invented clients, prices, statistics, reviews, claims or contact details. Label synthetic demo data and keep unapproved information out of a live release.
- Use licensed or authorized media. Choose purposeful crops and specify dimensions. Keep meaningful subjects visible on phones. Provide useful alternative text for informative images and empty alternatives for decorative ones. Review text inside illustrations too.
- Plan layout for a narrow screen first. Use intrinsic sizing, wrapping, content-based breakpoints and sensible maximum widths. Reorganize dense navigation and wide tables. Keep key actions discoverable. Never hide a layout bug with global overflow clipping.
- Respect the user's language and locale, including direction, pluralization, time zones and currency. Stress-test long names, translations, large numbers, unbroken text and enlarged text. Use concise feedback for asynchronous actions.

## Make interaction complete

Use the [component guide](components.md) for native patterns, typed integration and cleanup. Recheck keyboard behavior after adapting them.

- Use semantic landmarks, a descriptive primary heading, logical heading levels, real links, buttons and visible labels. Make repeated navigation skippable. Keep visual order and reading order aligned.
- Provide clear hover, active, disabled, error, loading and keyboard focus states. Support reduced motion, coarse pointers and zoom. Avoid color-only signals. Check contrast and keyboard operation against the requested accessibility target.
- Test keyboard navigation in both directions. Keep focus on meaningful content across route transitions. Give dialogs an accessible name, contain focus while modal, support Escape where appropriate and return focus on close. Provide alternatives to dragging and hover-only controls.
- Preserve useful form input after an error. Associate messages with fields. Announce status changes, focus the first actionable error and keep buttons usable after a failed request.
- Verify real destinations, browser history, deep links, loading, empty results, recovery, slow connections, expired sessions and duplicate submissions wherever relevant.

## Inspect the result

Capture the first screen and a full-page view at phone and desktop sizes. View actual screenshots at readable scale. Check alignment, contrast, text clipping, animation, sticky overlaps, density, vertical rhythm, cropped images, keyboard focus and bottom-of-page spacing. Inspect tablet and intermediate widths around breakpoints. Compare with supplied references and correct visible mismatches. Recheck the release build after fixes.
