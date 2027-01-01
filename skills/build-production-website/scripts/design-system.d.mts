export type Intent = 'attend' | 'shop' | 'book' | 'manage' | 'read'
export type Priority = 'explore' | 'act'
export type Palette = 'vermilion' | 'clay' | 'marine' | 'graphite' | 'grove'
export type Face = 'serif' | 'sans' | 'mono'
export type Role = 'ink' | 'muted' | 'paper' | 'onAccent' | 'accent' | 'focus'

export interface DesignBrief {
  subject: string
  audience: string
  action: string
  intent: Intent
  priority: Priority
  artwork?: boolean
  palette?: Palette
  face?: Face
  colors?: Partial<Record<Role, string>>
}
export interface DesignPlan extends Pick<DesignBrief, 'subject' | 'audience' | 'action' | 'intent' | 'priority'> {
  composition: {
    title: string
    desktop: string
    mobile: string
    reason: string
    alternative: { title: string, useWhen: string }
    media: string
    artwork: boolean
  }
  palette: Palette
  colors: Record<Role, string>
  type: {
    face: Face
    display: string
    body: string
    size: string
    weight: number
    tracking: string
    leading: number
    bodySize: string
    bodyLeading: number
    measure: string
    numbers: 'normal' | 'tabular-nums'
  }
  space: { gap: string, gutter: string, radius: string }
  checks: Array<{ foreground: Role, background: Role, minimum: number, ratio: number, pass: boolean }>
  status: 'needs-color-changes' | 'ready-for-review'
  review: string[]
}

export const choices: Readonly<{
  intents: readonly Intent[]
  priorities: readonly Priority[]
  palettes: readonly Palette[]
  faces: readonly Face[]
}>
export function planDesign(brief: DesignBrief): DesignPlan
export function designCSS(brief: DesignBrief): string
export function contrast(foreground: string, background: string): number
