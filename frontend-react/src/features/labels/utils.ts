import type { ProjectLabel } from './types'
import type { LabelKind } from '@/features/projects/types'

export function labelPageUrl(projectId: number, kind: LabelKind, page = '') {
  return `/projects/${projectId}/labels/${page}?type=${kind}`
}

export const labelColumns = [
  { field: 'text', label: ['generic.name', 'Name'] as const },
  { field: 'suffix_key', label: ['react.shortcut', 'Shortcut'] as const },
  { field: 'background_color', label: ['labels.color', 'Color'] as const },
] as const

export type LabelSortField = (typeof labelColumns)[number]['field']
export type LabelSort = { field: LabelSortField; descending: boolean }

export function labelShortcut(label: Pick<ProjectLabel, 'prefix_key' | 'suffix_key'>) {
  return label.suffix_key
    ? [label.prefix_key?.replaceAll(' ', ' + '), label.suffix_key].filter(Boolean).join(' + ')
    : ''
}
