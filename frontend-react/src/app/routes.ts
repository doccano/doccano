import type { LabelEditorRoute } from '@/features/labels/types'
import type { ProjectSection } from '@/features/projects/types'

type StaticPage = 'home' | 'login' | 'projects' | 'createProject' | 'notFound'

type ProjectRoute = {
  projectId: string
  section: ProjectSection
  labelEditor?: LabelEditorRoute
  exampleId?: string
}

const routes = new Map<string, StaticPage>([
  ['', 'home'],
  ['/auth', 'login'],
  ['/projects', 'projects'],
  ['/projects/create', 'createProject'],
])

const projectSections: ReadonlySet<string> = new Set<
  Exclude<ProjectSection, 'home' | 'dataset/edit'>
>([
  'dataset',
  'dataset/import',
  'dataset/export',
  'labels',
  'members',
  'comments',
  'guideline',
  'metrics',
  'settings',
  'text-classification',
  'image-classification',
  'image-captioning',
  'object-detection',
  'segmentation',
  'speech-to-text',
  'sequence-labeling',
  'intent-detection-and-slot-filling',
  'sequence-to-sequence',
])

function resolveProjectRoute(path: string): ProjectRoute | undefined {
  const project = /^\/projects\/([0-9]+)(?:\/(.+))?$/.exec(path)
  if (!project) return

  const [, projectId, section = 'home'] = project
  if (project[2] === undefined || projectSections.has(section)) {
    return { projectId, section: section as ProjectSection }
  }

  if (section === 'labels/add' || section === 'labels/import') {
    return {
      projectId,
      section: 'labels',
      labelEditor: { mode: section === 'labels/add' ? 'create' : 'import' },
    }
  }

  const labelEdit = /^labels\/([0-9]+)\/edit$/.exec(section)
  if (labelEdit) {
    return { projectId, section: 'labels', labelEditor: { mode: 'edit', labelId: labelEdit[1] } }
  }

  const datasetEdit = /^dataset\/([0-9]+)\/edit$/.exec(section)
  if (datasetEdit) {
    return { projectId, section: 'dataset/edit', exampleId: datasetEdit[1] }
  }
}

export type AppRoute = StaticPage | ProjectRoute

export function resolveRoute(pathname: string): AppRoute {
  const path = pathname.replace(/\/$/, '')
  return routes.get(path) ?? resolveProjectRoute(path) ?? 'notFound'
}
