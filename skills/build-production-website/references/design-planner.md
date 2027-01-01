# Plan a design from a brief

Use this when the brief leaves the visual direction open or a team needs reusable CSS variables. Start with the existing brand, components and approved references. Keep them authoritative. The planner proposes two ways to organize a task. Use a native design system directly when it already makes these decisions.

## Translate the brief

Turn the user's words into a short JSON file in a private working directory. Never put customer records or secrets in it. Keep assumptions distinct from supplied content. Write the action as a short verb phrase that follows “to”. Use a real page title for the subject so the type scale can anticipate long headings.

```json
{
  "subject": "Saturday print fair",
  "audience": "first-time visitors",
  "action": "find a print workshop",
  "intent": "attend",
  "priority": "explore",
  "artwork": true
}
```

Pick the nearest task for this route. A museum could need three different layouts for its program, shop and archive. Keep shared tokens consistent across those routes.

| Intent | Explore first | Act first |
| --- | --- | --- |
| `attend` | Event poster | Program and times |
| `shop` | Product study | Variant and price |
| `book` | Service scope | Appointment availability |
| `manage` | Workload overview | Exception queue |
| `read` | Feature opening | Direct answer |

Use `explore` for someone deciding whether the offer fits. Use `act` for a visitor with a known goal. Mark `artwork` true only for useful assets you can actually supply. It defaults to false. Management views lead with records regardless. Optional `palette` values are `vermilion`, `clay`, `marine`, `graphite` and `grove`. The optional display `face` is `serif`, `sans` or `mono`. Choose these independently of industry.

## Generate and compare

Save the input as `brief.json` and use the installed skill folder for `SKILL_DIR`. Run with Node 24. Neither command needs a network connection or a package install.

```sh
node "$SKILL_DIR/scripts/plan-design.mjs" --brief brief.json
node "$SKILL_DIR/scripts/plan-design.mjs" --brief brief.json --css
```

Inspect the JSON proposal and its alternative. Compare priorities against the actual traffic source and intended action. For a complex page, sketch both with the same content. Keep one concrete reason for selecting the hierarchy. Change the composition if it obscures a constraint such as price, venue or account status. Avoid presenting a template choice as a user requirement.

To adapt a supplied brand, pass `colors` with any of `paper`, `ink`, `muted`, `accent`, `onAccent` and `focus` as six-digit hex strings. Explicit colors are preserved. When changing the accent alone, the planner chooses black or white label text by contrast. Inspect the result before adoption.

Five local checks use unrounded contrast ratios. Ink and muted text on paper and text on the accent require 4.5 to 1. The accent boundary and offset focus ring against paper require 3 to 1. Ratios displayed in JSON are rounded down. Exit 1 reports a palette conflict and suppresses CSS. Exit 2 means invalid input. Keep conflicting brand colors for decorative use or suggest a separate accessible role. A successful result still needs visual and interaction review.

## Apply the proposal

Carry the hierarchy into the DOM. Place the primary decision and its supporting facts together. With no artwork, remove the media track and give its space to useful content. Use the generated CSS in a new file, or map its roles to the project's tokens. Never overwrite the existing theme automatically. A minimal mapping follows.

```css
body {
  color: var(--bpw-ink);
  background: var(--bpw-paper);
  font: var(--bpw-body-size) / var(--bpw-body-leading) var(--bpw-body-font);
  font-variant-numeric: var(--bpw-numbers);
}
h1 {
  font: var(--bpw-display-weight) var(--bpw-display-size) / var(--bpw-display-leading) var(--bpw-display-font);
  letter-spacing: var(--bpw-display-tracking);
  overflow-wrap: anywhere;
}
.prose { max-inline-size: var(--bpw-measure); }
.primary { color: var(--bpw-on-accent); background: var(--bpw-accent); }
:focus-visible { outline: 3px solid var(--bpw-focus); outline-offset: 3px; }
```

Set the actual breakpoints by observing collisions. Verify computed type, wrapping, keyboard focus, image crops and all control states on the real surfaces. Check a long translated title, narrow screens, zoom and missing assets. Repeat the primary interaction and the task-specific check from the plan. Use [visual review](visual-checks.md) and preserve [approved comparisons](visual-regression.md) on repeat releases. Record what changed after looking at the result. The planner does not evaluate screenshots, certify accessibility or judge visual quality.

## JavaScript and TypeScript

Use [the shared module](../scripts/design-system.mjs) directly from a project script. Its adjacent [type declarations](../scripts/design-system.d.mts) describe the brief, plan and export functions. Use a relative import to your installation. The example assumes the project root and the Codex install path.

```ts
import { planDesign, designCSS, type DesignBrief } from './.agents/skills/build-production-website/scripts/design-system.mjs'

const brief = {
  subject: 'Evening sessions',
  audience: 'returning members',
  action: 'select a class',
  intent: 'book',
  priority: 'act'
} satisfies DesignBrief

const plan = planDesign(brief)
if (plan.status === 'ready-for-review') console.log(designCSS(brief))
else console.log(plan.checks.filter(pair => !pair.pass))
```

The function returns plain data. Treat the subject, audience and action as untrusted text when displaying the plan. Render them with text nodes. The CSS generator uses validated colors and built-in values only.
