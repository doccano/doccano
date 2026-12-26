import { useTranslation } from 'react-i18next'
import { Label } from '@/components/ui/label'
import { PaginationButtons } from '@/components/ui/pagination-buttons'
import type { ProjectPage } from '../types'
import { pageSizes, projectUrl } from '../project-query'
import type { ProjectQuery } from '../project-query'

export function ProjectPagination({
  projects,
  query,
}: {
  projects: ProjectPage
  query: ProjectQuery
}) {
  const { t } = useTranslation()
  return (
    <nav
      className="flex flex-wrap items-center justify-end gap-x-5 gap-y-3 border-t p-4"
      aria-label={t('react.project-pagination', 'Project pagination')}
    >
      <div className="flex items-center gap-2">
        <Label htmlFor="project-limit">{t('react.rows-per-page', 'Rows per page')}</Label>
        <select
          id="project-limit"
          className="h-9 rounded-md border border-input bg-card px-2 text-sm"
          value={query.limit}
          onChange={(event) =>
            window.location.assign(projectUrl({ ...query, limit: Number(event.target.value) }, 0))
          }
        >
          {pageSizes.map((limit) => (
            <option key={limit} value={limit}>
              {limit}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm text-muted-foreground">
        {projects.results.length > 0
          ? t('react.project-page-range', {
              defaultValue: '{first}–{last} of {total} projects',
              first: query.offset + 1,
              last: query.offset + projects.results.length,
              total: projects.count,
            })
          : t('react.0-projects', '0 projects')}
      </p>
      <PaginationButtons
        count={projects.count}
        limit={query.limit}
        offset={query.offset}
        pageHref={(offset) => projectUrl(query, offset)}
      />
    </nav>
  )
}
