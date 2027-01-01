import { pricing, table, navigation, dialog, inquiry, type Dispose, type Receiver } from '../skills/build-production-website/assets/components/components.js'

declare const receive: Receiver
declare const form: HTMLFormElement
declare const root: HTMLElement
const cleanups: Dispose[] = [pricing(root), table(root), navigation(root), dialog(root), inquiry(form, receive)]
cleanups.forEach(stop => stop())
// @ts-expect-error A form cannot be enabled without an actual receiver.
inquiry(form)
// @ts-expect-error A receiver must resolve with a confirmation string.
inquiry(form, async () => true)
// @ts-expect-error The root for inquiry must be a form.
inquiry(root, receive)
