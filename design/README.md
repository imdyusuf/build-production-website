# Design lab

[Open the lab](https://imdyusuf.github.io/build-production-website/design/) or run `npm run demo:design` in the repository with Node 24. The local preview listens on [port 4173](http://127.0.0.1:4173/). Use the development branch for these tools.

## Try one brief twice

Start with Offset, a fictional print festival. Choose the second workshop, open the session, then switch from **Explore first** to **Act first**. The program moves ahead of the poster. The selected session stays open. Change the palette, try a display face or remove the artwork. The URL keeps the layout choices. The phone setting caps the component at 390 CSS pixels. It does not emulate a device.

| Sample | Explore first | Act first | Try this |
| --- | --- | --- | --- |
| [Festival](https://imdyusuf.github.io/build-production-website/design/?intent=attend) | Poster and date | Workshop times | Choose a session |
| [Store](https://imdyusuf.github.io/build-production-website/design/?intent=shop) | Product and material | Variant and price | Change the lamp finish |
| [Repair studio](https://imdyusuf.github.io/build-production-website/design/?intent=book) | Service scope | Appointment times | Review a time |
| [Operations](https://imdyusuf.github.io/build-production-website/design/?intent=manage) | Shift summary | Exception queue | Inspect a shipment |
| [Journal](https://imdyusuf.github.io/build-production-website/design/?intent=read) | Illustrated feature | Field observation | Open a passage |

These are local interactions with fictional data and original vector illustrations. No purchase, booking or shipment services are connected. The examples use the same [planner](../skills/build-production-website/scripts/design-system.mjs) as the CLI. The example styles scope variables to the preview, use container units there and add composition-specific sizing. The exported variables use viewport units.

## Use your own brief

Use **Get brief JSON** or edit [brief.json](brief.json). Translate the business request into the [supported fields](../skills/build-production-website/references/design-planner.md). From the repository root, print the layout decisions and CSS.

```sh
node skills/build-production-website/scripts/plan-design.mjs --brief design/brief.json
node skills/build-production-website/scripts/plan-design.mjs --brief design/brief.json --css
```

Choose a pale action color close to the paper to reproduce a blocked export. The preview retains the original palette, the download explains the conflict and CSS export stays disabled. Restore the palette to continue. Do the same check in a terminal by adding `"colors": { "accent": "#fff4da" }` to the festival brief.

## Verify a change

After [browser setup](../docs/install.md#browser-checks), run `npm run test:design`. The tests check TypeScript usage, planner decisions, color thresholds, unsafe input, browser state, exports and keyboard controls. They do not rank design quality. Review real content, fonts, interaction states and brand constraints before adoption.
