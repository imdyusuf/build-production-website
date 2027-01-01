# Reusable website components

Use these patterns when the site lacks an equivalent. Prefer its established controls, tokens and framework conventions. The print studio is fictional. Replace its identity, text, prices, routes and illustration before delivery.

## Choose only the pieces you need

| Starting HTML | JavaScript export | Behavior to preserve |
| --- | --- | --- |
| [Navigation](../assets/components/navigation.html) | `navigation(root)` | A disclosure below 35rem of available space. Escape returns to Menu. With scripts off, all links remain visible. |
| [Inquiry](../assets/components/form.html) | `inquiry(form, send)` | Inline errors, first invalid field focus, one pending request and preserved values on failure. Requires a receiver. |
| [Table](../assets/components/table.html) | `table(root)` | Stable column sorting, filter, result count, keyboard scrolling and empty state. Supply numeric `data-value` keys for formatted dates. |
| [Dialog](../assets/components/dialog.html) | `dialog(root)` | Native modal, initial focus, Escape, explicit close and focus return. Keep essential information available outside the modal. |
| [Pricing](../assets/components/pricing.html) | `pricing(root)` | Linked radio choices display the full charge per period. Values are integer cents in a two-decimal currency. The server owns final amounts. |
| [Responsive layout](../assets/components/layout.html) | None | Two columns wrap into a single column within a narrow parent. Preserve reading order at both widths. |

Copy the selected markup into the page, link [components.css](../assets/components/components.css) and import from [components.js](../assets/components/components.js) as an ES module. Keep [components.d.ts](../assets/components/components.d.ts) beside it for TypeScript. No runtime packages are required. Adjust heading levels and corresponding styles for the surrounding page. Set real link destinations. Give each instance unique IDs, matching ARIA references and distinct radio group names.

```js
import { navigation, table } from './components.js'

export function mountPage(container) {
  const stopMenu = navigation(container.querySelector('.bpw-nav'))
  const stopTable = table(container.querySelector('.bpw-table'))
  return () => {
    stopTable()
    stopMenu()
  }
}
```

Call after insertion into the document. Each initializer owns one root until its cleanup function runs. Run cleanup before replacing rows or leaving the page. For framework components, implement the same behavior in the framework or mount on a stable ref after hydration and clean up on unmount. Avoid letting two renderers update the same nodes.

## Match the site

The [design planner](design-planner.md) exports the CSS variables. Set `--bpw-paper`, `--bpw-ink`, `--bpw-muted`, `--bpw-accent`, `--bpw-on-accent`, `--bpw-focus`, the font roles and `--bpw-radius` on a parent. Keep visible focus and selected states. Check long translations, zoom and narrow containers inside desktop layouts.

## Connect forms deliberately

Leave the fieldset disabled until you have an approved receiver. Provide `send(data, signal)` returning a promise for a nonempty, user-safe receipt string. Pass the signal to the request, validate the response against the service contract and reject any unconfirmed outcome. Keep secrets on the server. The receipt renders as plain text. Aborting a request cannot undo a server write.

Use a stable operation ID for retries of the same write. Reconcile an unknown result before sending again. Verify the record independently in an isolated service and check what survives reload. Follow the [journey guide](journeys.md) for the full flow. The demonstration simulates both outcomes locally.

## Check your integration

Use Tab, Shift+Tab, Enter, arrow keys and Escape. Test resizing with the menu open, empty and restored search results, numeric sorting, both billing periods, failed writes, a rapid second submit and disposal during a request. Check the actual page with scripts blocked. Offer a fallback for every required action. An automated accessibility scan alone cannot verify assistive technology behavior.
