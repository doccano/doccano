import { useTranslation } from 'react-i18next'
import { getProjectTypeLabel } from '../utils'
import type { Project } from '../types'
import { columns, projectUrl } from '../project-query'
import type { ProjectQuery } from '../project-query'

type ProjectTableProps = {
  projects: Project[]
  query: ProjectQuery
  canSelect: boolean
  selectionDisabled: boolean
  selected: number[]
  onSelectionChange: (ids: number[]) => void
}

export function ProjectTable({
  projects,
  query,
  canSelect,
  selectionDisabled,
  selected,
  onSelectionChange,
}: ProjectTableProps) {
  const { t, i18n } = useTranslation()
  const dateFormat = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const allSelected = projects.length > 0 && selected.length === projects.length

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm" aria-label={t('header.projects', 'Projects')}>
        <thead className="bg-muted">
          <tr>
            {canSelect && (
              <th scope="col" className="px-4 py-3">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  aria-label={t(
                    'react.select-all-projects-on-this-page',
                    'Select all projects on this page',
                  )}
                  checked={allSelected}
                  disabled={selectionDisabled}
                  ref={(checkbox) => {
                    if (checkbox) checkbox.indeterminate = !allSelected && selected.length > 0
                  }}
                  onChange={() =>
                    onSelectionChange(allSelected ? [] : projects.map(({ id }) => id))
                  }
                />
              </th>
            )}
            {columns.map(({ key, field, label: [message, defaultValue] }) => {
              const label = t(message, { defaultValue })
              const direction =
                query.ordering === field
                  ? 'ascending'
                  : field && query.ordering === '-' + field
                    ? 'descending'
                    : undefined
              return (
                <th key={key} scope="col" aria-sort={direction} className="px-4 py-3 font-semibold">
                  {field ? (
                    <a
                      className="inline-flex items-center gap-2 rounded-sm hover:text-primary"
                      href={projectUrl(
                        { ...query, ordering: direction === 'ascending' ? '-' + field : field },
                        0,
                      )}
                      aria-label={
                        direction === 'ascending'
                          ? t('react.sort-column-descending', {
                              defaultValue: 'Sort {column} descending',
                              column: label,
                            })
                          : t('react.sort-column-ascending', {
                              defaultValue: 'Sort {column} ascending',
                              column: label,
                            })
                      }
                    >
                      {label}
                      <span
                        aria-hidden="true"
                        className={direction ? 'text-primary' : 'text-muted-foreground'}
                      >
                        {direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}
                      </span>
                    </a>
                  ) : (
                    label
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="border-t align-top hover:bg-muted/50">
              {canSelect && (
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label={`Select ${project.name}`}
                    checked={selected.includes(project.id)}
                    disabled={selectionDisabled}
                    onChange={(event) =>
                      onSelectionChange(
                        event.target.checked
                          ? [...selected, project.id]
                          : selected.filter((id) => id !== project.id),
                      )
                    }
                  />
                </td>
              )}
              <th scope="row" className="min-w-32 px-4 py-3 font-medium">
                <a
                  className="text-primary underline-offset-4 hover:underline"
                  href={`/projects/${project.id}/`}
                >
                  {project.name}
                </a>
              </th>
              <td className="min-w-40 px-4 py-3 text-muted-foreground">
                {project.description || '—'}
              </td>
              <td className="min-w-36 px-4 py-3">{getProjectTypeLabel(project.project_type, t)}</td>
              <td className="whitespace-nowrap px-4 py-3">
                <time dateTime={project.created_at}>
                  {dateFormat.format(new Date(project.created_at))}
                </time>
              </td>
              <td className="px-4 py-3">{project.author || '—'}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {project.tags.map((tag) => (
                    <span key={tag.id} className="rounded-full border px-2 py-0.5 text-xs">
                      {tag.text}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
