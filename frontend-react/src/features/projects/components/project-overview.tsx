import { useTranslation } from 'react-i18next'
import { Card, CardHeader } from '@/components/ui/card'
import { getProjectTypeLabel } from '../utils'
import type { ProjectDetails } from '../types'
import { ProjectGuide } from './project-guide'

export function ProjectOverview({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  return (
    <Card className="gap-4 overflow-hidden pb-0">
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{project.name}</h1>
        <p className="text-sm font-medium text-muted-foreground">
          {getProjectTypeLabel(project.project_type, t)}
        </p>
        {project.description && (
          <p className="text-sm whitespace-pre-wrap wrap-anywhere">{project.description}</p>
        )}
        {project.tags.length > 0 && (
          <ul role="list" className="mt-1 flex flex-wrap gap-1">
            {project.tags.map(({ id, text }) => (
              <li
                key={id}
                className="max-w-full rounded-full border px-2 py-0.5 text-xs wrap-anywhere"
              >
                {text}
              </li>
            ))}
          </ul>
        )}
        <h2 className="mt-3 text-lg font-semibold">
          {t('projectHome.welcome', 'Welcome to doccano')}
        </h2>
      </CardHeader>
      <ProjectGuide />
    </Card>
  )
}
