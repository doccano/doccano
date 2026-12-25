import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getProjectLabelKinds } from '@/features/projects/utils'
import type { LabelKind, ProjectDetails } from '@/features/projects/types'
import { labelPageUrl } from '../utils'
import { LabelKindList } from './label-kind-list'

const kindNames = { category: 'Category', span: 'Span', relation: 'Relation' }

export function LabelList({
  project,
  isProjectAdmin,
}: {
  project: ProjectDetails
  isProjectAdmin: boolean
}) {
  const { t } = useTranslation()
  const kinds = getProjectLabelKinds(project.project_type, project.use_relation)
  const requestedKind = new URLSearchParams(window.location.search).get('type')
  const [kind, setKind] = useState(() => kinds.find((item) => item === requestedKind) ?? kinds[0])

  if (!kinds.length || (!isProjectAdmin && !project.allow_member_to_create_label_type)) {
    return (
      <Card className="px-6">
        <h1 className="text-xl font-semibold">
          {t('react.labels-unavailable', 'Labels unavailable')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t(
            'react.label-management-is-unavailable-for-this-project-or-your-role',
            'Label management is unavailable for this project or your role.',
          )}
        </p>
      </Card>
    )
  }

  return (
    <section className="min-w-0">
      <h1 className="sr-only">{t('labels.labels', 'Labels')}</h1>
      {kinds.length > 1 ? (
        <Tabs
          value={kind}
          onValueChange={(value) => {
            const nextKind = value as LabelKind
            setKind(nextKind)
            window.history.replaceState(null, '', labelPageUrl(project.id, nextKind))
          }}
          className="gap-3"
        >
          <TabsList
            aria-label={t('react.label-type', 'Label type')}
            className="max-w-full flex-wrap group-data-[orientation=horizontal]/tabs:h-auto"
          >
            {kinds.map((value) => (
              <TabsTrigger key={value} value={value}>
                {kindNames[value]}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent key={kind} value={kind} className="min-w-0">
            <LabelKindList projectId={project.id} kind={kind} canManage={isProjectAdmin} />
          </TabsContent>
        </Tabs>
      ) : (
        <LabelKindList projectId={project.id} kind={kind} canManage={isProjectAdmin} />
      )}
    </section>
  )
}
