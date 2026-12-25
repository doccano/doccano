import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { loadProjectLabels, projectLabelsKey } from '@/features/labels/api/labels-api'
import { loadLabelDistribution, loadMemberProgress } from '../api/metrics-api'
import { getProjectLabelKinds } from '@/features/projects/utils'
import type { LabelKind } from '@/features/projects/types'
import type { ProjectDetails } from '@/features/projects/types'

const distributionTitles = {
  category: 'Category Distribution',
  span: 'Span Distribution',
  relation: 'Relation Distribution',
}

export function ProjectStatistics({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  const kinds = getProjectLabelKinds(project.project_type, project.use_relation)

  return (
    <section className="grid min-w-0 content-start gap-4">
      <h1 className="text-xl font-semibold">{t('statistics.statistics', 'Statistics')}</h1>
      <MemberProgressCard projectId={project.id} />
      {kinds.map((kind) => (
        <LabelDistributionCard key={kind} projectId={project.id} kind={kind} />
      ))}
    </section>
  )
}

function MetricError({ message, retry }: { message: string; retry: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
      <Button variant="outline" size="sm" onClick={retry}>
        {t('react.retry', 'Retry')}
      </Button>
    </div>
  )
}

function MemberProgressCard({ projectId }: { projectId: number }) {
  const { t } = useTranslation()
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['project-metrics', projectId, 'member-progress'],
    queryFn: ({ signal }) => loadMemberProgress(projectId, signal),
  })

  return (
    <Card className="gap-4 p-4 sm:p-6">
      <h2 className="font-semibold">{t('react.member-progress', 'Member Progress')}</h2>
      {isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t('react.loading-member-progress', 'Loading member progress…')}
        </p>
      ) : isError ? (
        <MetricError
          message={t('react.could-not-load-member-progress', 'Could not load member progress.')}
          retry={() => void refetch()}
        />
      ) : !data.progress.length ? (
        <p className="text-sm text-muted-foreground">
          {t('react.no-project-members', 'No project members.')}
        </p>
      ) : (
        <ul className="grid gap-4">
          {data.progress.map(({ user, done }) => (
            <li key={user} className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="wrap-anywhere font-medium">{user}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {done} / {data.total}
                </span>
              </div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: data.total ? `${(done / data.total) * 100}%` : '0%' }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LabelDistributionCard({ projectId, kind }: { projectId: number; kind: LabelKind }) {
  const { t } = useTranslation()
  const memberId = useId()
  const [selected, setSelected] = useState('')
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['project-metrics', projectId, kind],
    queryFn: ({ signal }) => loadLabelDistribution(projectId, kind, signal),
  })
  const { data: labels } = useQuery({
    queryKey: [...projectLabelsKey(projectId), kind],
    queryFn: ({ signal }) => loadProjectLabels(projectId, kind, signal),
  })
  const members = Object.keys(data ?? {})
  const member = members.includes(selected) ? selected : members[0]
  const counts = Object.entries(data?.[member] ?? {}).sort(([a], [b]) => a.localeCompare(b))
  const max = Object.values(data ?? {}).reduce(
    (highest, memberCounts) =>
      Object.values(memberCounts).reduce((peak, count) => Math.max(peak, count), highest),
    1,
  )
  const colors = new Map(labels?.map(({ text, background_color }) => [text, background_color]))

  return (
    <Card className="gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{distributionTitles[kind]}</h2>
        {members.length > 0 && (
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <label htmlFor={memberId} className="text-muted-foreground">
              {t('react.member', 'Member')}
            </label>
            <select
              id={memberId}
              aria-label={`${distributionTitles[kind]} member`}
              value={member}
              onChange={(event) => setSelected(event.target.value)}
              className="h-8 min-w-0 rounded-md border bg-card px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
            >
              {members.map((username) => (
                <option value={username} key={username}>
                  {username}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t('react.loading-label-distribution', 'Loading label distribution…')}
        </p>
      ) : isError ? (
        <MetricError
          message={t(
            'react.could-not-load-label-distribution',
            'Could not load label distribution.',
          )}
          retry={() => void refetch()}
        />
      ) : !members.length ? (
        <p className="text-sm text-muted-foreground">
          {t('react.no-project-members', 'No project members.')}
        </p>
      ) : !counts.length ? (
        <p className="text-sm text-muted-foreground">
          {t('react.no-labels-defined', 'No labels defined.')}
        </p>
      ) : (
        <ul className="grid gap-3">
          {counts.map(([label, count]) => (
            <li
              key={label}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)_auto] items-center gap-3 text-sm"
            >
              <span className="wrap-anywhere">{label}</span>
              <div aria-hidden="true" className="h-3 overflow-hidden rounded-sm bg-muted">
                <div
                  className="h-full rounded-sm bg-primary"
                  style={{ width: `${(count / max) * 100}%`, backgroundColor: colors.get(label) }}
                />
              </div>
              <span className="min-w-8 text-right tabular-nums text-muted-foreground">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
