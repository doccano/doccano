import {
  BookOpen,
  ChartColumnIncreasing,
  House,
  type LucideIcon,
  MessageSquareText,
  Pencil,
  SlidersHorizontal,
  Table,
  Tag,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getAnnotationSection, supportsProjectLabels } from '../utils'
import type { ProjectSection } from '../types'
import type { ProjectDetails } from '../types'

export function ProjectNavigation({
  project,
  isProjectAdmin,
  section,
}: {
  project: ProjectDetails
  isProjectAdmin: boolean
  section: ProjectSection
}) {
  const { t } = useTranslation()
  const showLabels =
    supportsProjectLabels(project.project_type) &&
    (isProjectAdmin || project.allow_member_to_create_label_type)
  const pages: {
    label: string
    message: string
    href: string
    current: boolean
    icon: LucideIcon
  }[] = [
    {
      label: 'Home',
      icon: House,
      message: 'projectHome.home',
      href: `/projects/${project.id}/`,
      current: section === 'home',
    },
    {
      label: 'Dataset',
      icon: Table,
      message: 'dataset.dataset',
      href: `/projects/${project.id}/dataset/`,
      current: section === 'dataset' || section.startsWith('dataset/'),
    },
  ]
  if (showLabels)
    pages.push({
      label: 'Labels',
      icon: Tag,
      message: 'labels.labels',
      href: `/projects/${project.id}/labels/`,
      current: section === 'labels',
    })
  if (isProjectAdmin)
    pages.push(
      {
        label: 'Members',
        icon: Users,
        message: 'members.members',
        href: `/projects/${project.id}/members/`,
        current: section === 'members',
      },
      {
        label: 'Comments',
        icon: MessageSquareText,
        message: 'comments.comments',
        href: `/projects/${project.id}/comments/`,
        current: section === 'comments',
      },
      {
        label: 'Guideline',
        icon: BookOpen,
        message: 'guideline.guideline',
        href: `/projects/${project.id}/guideline/`,
        current: section === 'guideline',
      },
      {
        label: 'Statistics',
        icon: ChartColumnIncreasing,
        message: 'statistics.statistics',
        href: `/projects/${project.id}/metrics/`,
        current: section === 'metrics',
      },
      {
        label: 'Settings',
        icon: SlidersHorizontal,
        message: 'settings.title',
        href: `/projects/${project.id}/settings/`,
        current: section === 'settings',
      },
    )
  const annotationSection = getAnnotationSection(project.project_type)
  const canAnnotate = annotationSection !== undefined
  if (canAnnotate)
    pages.unshift({
      label: 'Start annotation',
      icon: Pencil,
      message: 'home.startAnnotation',
      href: `/projects/${project.id}/${annotationSection}/`,
      current: section === annotationSection,
    })

  return (
    <aside className="rounded-lg border bg-card p-3 md:self-start">
      <nav aria-label={t('react.project-navigation', 'Project navigation')} className="grid gap-3">
        <div className="flex flex-wrap gap-1 md:grid">
          {pages.map(({ label, message, href, current, icon: Icon }) => (
            <a
              key={label}
              href={href}
              aria-current={current ? 'page' : undefined}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
              {t(message, label)}
            </a>
          ))}
        </div>
        {!canAnnotate && (
          <div className="px-3">
            <p className="text-sm font-medium">
              {t('react.pages-not-yet-available', 'Pages not yet available')}
            </p>
            <ul
              className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground md:grid"
              role="list"
            >
              <li className="flex items-center gap-2">
                <Pencil aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                {t('home.startAnnotation', 'Start annotation')}
              </li>
            </ul>
          </div>
        )}
      </nav>
    </aside>
  )
}
