import type { ImageTone } from './types'

type Shortcut = { prefix_key?: string | null; suffix_key?: string | null }

export const defaultImageTone: ImageTone = { brightness: 100, contrast: 100 }

export function imageToneFilter({ brightness, contrast }: ImageTone) {
  return `brightness(${brightness}%) contrast(${contrast}%)`
}

export function shortcut(label: Shortcut) {
  return [label.prefix_key?.replaceAll(' ', '+'), label.suffix_key].filter(Boolean).join('+')
}

export function matchesShortcut(event: KeyboardEvent, label: Shortcut) {
  const key = /^Digit(\d)$/.exec(event.code)?.[1] ?? event.key.toLowerCase()
  if (!label.suffix_key || key !== label.suffix_key.toLowerCase()) return false
  const modifiers = label.prefix_key?.split(' ') ?? []
  return (
    event.ctrlKey === modifiers.includes('ctrl') &&
    event.shiftKey === modifiers.includes('shift') &&
    event.altKey === modifiers.includes('alt') &&
    event.metaKey === modifiers.includes('meta')
  )
}
