import { choices, designCSS, planDesign, type DesignBrief } from '../skills/build-production-website/scripts/design-system.mjs'

const brief = { subject: 'A field guide', intent: 'read', priority: 'act', audience: 'walkers',
  action: 'identify a tree', colors: { ink: '#131d13' } } satisfies DesignBrief
const plan = planDesign(brief)
if (choices.intents.includes(plan.intent) && plan.status === 'ready-for-review') {
  const css: string = designCSS(brief)
  console.log(css, plan.type.bodySize, plan.colors.onAccent)
}
// @ts-expect-error Unrecognized priorities must be rejected at compile time.
planDesign({ ...brief, priority: 'random' })
