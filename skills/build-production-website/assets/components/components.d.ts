export type Dispose = () => void
export type Receiver = (data: FormData, signal: AbortSignal) => Promise<string>
export function navigation(root: HTMLElement): Dispose
export function dialog(root: HTMLElement): Dispose
export function inquiry(form: HTMLFormElement, send: Receiver): Dispose
export function table(root: HTMLElement): Dispose
export function pricing(root: HTMLElement): Dispose
