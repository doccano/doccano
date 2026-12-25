import { useTranslation } from 'react-i18next'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ProjectDetails } from '@/features/projects/types'
import { AutoLabelingSettings } from '@/features/auto-labeling/components/auto-labeling-settings'
import { ProjectSettings } from '@/features/projects/components/project-settings'

export function SettingsTabs({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  return (
    <Tabs defaultValue="project" className="min-w-0 gap-4">
      <TabsList
        aria-label={t('settings.title', 'Settings')}
        className="max-w-full flex-wrap group-data-[orientation=horizontal]/tabs:h-auto"
      >
        <TabsTrigger value="project">{t('react.project', 'Project')}</TabsTrigger>
        <TabsTrigger value="auto-labeling">{t('react.auto-labeling', 'Auto Labeling')}</TabsTrigger>
      </TabsList>
      <TabsContent value="project" forceMount className="min-w-0 data-[state=inactive]:hidden">
        <ProjectSettings project={project} />
      </TabsContent>
      <TabsContent value="auto-labeling" className="min-w-0">
        <AutoLabelingSettings project={project} />
      </TabsContent>
    </Tabs>
  )
}
