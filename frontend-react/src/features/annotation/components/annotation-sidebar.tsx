import { BookOpen, ChartColumnIncreasing, MessageSquareText } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import type { useAnnotationDocuments } from '../hooks/use-annotation-documents'
import type { AnnotationPanels } from '../hooks/use-annotation-panels'
import { AnnotationComments } from './annotation-comments'

const GuidelineMarkdown = lazy(() => import('./guideline-markdown'))

export function AnnotationPanelButtons({
  panels,
  commentsAvailable,
}: {
  panels: AnnotationPanels
  commentsAvailable: boolean
}) {
  const { t } = useTranslation()
  const {
    ids,
    commentsOpen,
    guidelineOpen,
    progressOpen,
    hasGuideline,
    toggleTab,
    toggleProgress,
  } = panels
  const commentsTitle = t('comments.comments', 'Comments')
  const progressTitle = t('react.annotation-progress', 'Annotation progress')
  const guidelineTitle = t('guideline.guideline', 'Guideline')

  return (
    <>
      <Button
        type="button"
        size="icon-sm"
        variant={commentsOpen ? 'secondary' : 'ghost'}
        title={commentsTitle}
        aria-label={commentsTitle}
        aria-controls={ids.comments}
        aria-pressed={commentsOpen}
        disabled={!commentsOpen && !commentsAvailable}
        onClick={() => toggleTab('comments')}
      >
        <MessageSquareText aria-hidden="true" strokeWidth={1.75} />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant={progressOpen ? 'secondary' : 'ghost'}
        title={progressTitle}
        aria-label={progressTitle}
        aria-controls={ids.progress}
        aria-expanded={progressOpen}
        onClick={toggleProgress}
      >
        <ChartColumnIncreasing aria-hidden="true" strokeWidth={1.75} />
      </Button>
      {hasGuideline && (
        <Button
          type="button"
          size="icon-sm"
          variant={guidelineOpen ? 'secondary' : 'ghost'}
          title={guidelineTitle}
          aria-label={guidelineTitle}
          aria-controls={ids.guideline}
          aria-pressed={guidelineOpen}
          onClick={() => toggleTab('guideline')}
        >
          <BookOpen aria-hidden="true" strokeWidth={1.75} />
        </Button>
      )}
    </>
  )
}

export function AnnotationSidebar({
  panels,
  guideline,
  progress,
  projectId,
  exampleId,
  username,
  unavailableMessage,
  navigating,
}: {
  panels: AnnotationPanels
  guideline: string
  progress: Pick<
    ReturnType<typeof useAnnotationDocuments>['progress'],
    'data' | 'isError' | 'refetch'
  >
  projectId: number
  exampleId: number | undefined
  username: string
  unavailableMessage: string
  navigating: boolean
}) {
  const { t } = useTranslation()
  const { ids, sidebarOpen, progressOpen, showTabs, hasGuideline, activeTab, selectTab } = panels
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const draftKey = `${projectId}:${exampleId}`
  const commentsTitle = t('comments.comments', 'Comments')
  const progressTitle = t('react.annotation-progress', 'Annotation progress')
  const guidelineTitle = t('guideline.guideline', 'Guideline')

  function updateDraft(value: string, submittedDraft?: string) {
    setDrafts((current) => {
      if (submittedDraft !== undefined && current[draftKey] !== submittedDraft) return current
      const next = { ...current }
      if (value) next[draftKey] = value
      else delete next[draftKey]
      return next
    })
  }

  return (
    <div
      hidden={!sidebarOpen}
      className="min-w-0 border-b text-sm lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:border-s"
    >
      <div className="flex flex-col lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]">
        <section
          id={ids.progress}
          aria-label={progressTitle}
          hidden={!progressOpen}
          className="shrink-0 p-4"
        >
          <h2 className="font-semibold">{progressTitle}</h2>
          {progress.data ? (
            <>
              <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 tabular-nums">
                <dt>{t('react.annotation-completed', 'Completed')}</dt>
                <dd>{progress.data.complete}</dd>
                <dt>{t('react.annotation-total', 'Total')}</dt>
                <dd>{progress.data.total}</dd>
              </dl>
              <progress
                aria-label={progressTitle}
                value={progress.data.complete}
                max={progress.data.total || 1}
                className="mt-3 block h-2 w-full accent-primary"
              />
            </>
          ) : progress.isError ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <p role="alert" className="text-destructive">
                {t('react.annotation-progress-error', 'Could not load annotation progress.')}
              </p>
              <Button variant="outline" size="sm" onClick={() => void progress.refetch()}>
                {t('react.retry', 'Retry')}
              </Button>
            </div>
          ) : (
            <p role="status" className="mt-2 text-muted-foreground">
              {t('generic.loading', 'Loading…')}
            </p>
          )}
        </section>
        <Tabs
          value={activeTab}
          onValueChange={selectTab}
          hidden={!activeTab}
          className={activeTab ? `min-h-0 gap-0 ${progressOpen ? 'border-t' : ''}` : 'hidden'}
        >
          {showTabs && (
            <TabsList className="flex w-full shrink-0 justify-start gap-2 rounded-none border-b bg-transparent p-2 group-data-[orientation=horizontal]/tabs:h-auto">
              <TabsTrigger value="comments" className="flex-none px-3">
                {commentsTitle}
              </TabsTrigger>
              <TabsTrigger value="guideline" className="flex-none px-3">
                {guidelineTitle}
              </TabsTrigger>
            </TabsList>
          )}
          <TabsContent
            value="comments"
            forceMount
            aria-labelledby={undefined}
            aria-label={commentsTitle}
            className="min-h-0 flex-[0_1_auto] flex-col data-[state=active]:flex data-[state=inactive]:hidden"
          >
            <section
              id={ids.comments}
              aria-label={commentsTitle}
              inert={navigating}
              className="flex min-h-0 flex-col"
            >
              {exampleId === undefined ? (
                <p role="status" className="p-4 text-muted-foreground">
                  {unavailableMessage}
                </p>
              ) : (
                <AnnotationComments
                  key={draftKey}
                  username={username}
                  projectId={projectId}
                  exampleId={exampleId}
                  enabled={activeTab === 'comments'}
                  draft={drafts[draftKey] ?? ''}
                  onDraftChange={updateDraft}
                />
              )}
            </section>
          </TabsContent>
          {hasGuideline && (
            <TabsContent
              value="guideline"
              forceMount
              aria-labelledby={undefined}
              aria-label={guidelineTitle}
              className="min-h-0 flex-[0_1_auto] flex-col p-4 data-[state=active]:flex data-[state=inactive]:hidden"
            >
              <section
                id={ids.guideline}
                aria-label={guidelineTitle}
                className="flex min-h-0 flex-col"
              >
                {activeTab === 'guideline' && (
                  <div
                    tabIndex={0}
                    className="max-h-[35dvh] overflow-y-auto overscroll-contain lg:max-h-none"
                  >
                    <Suspense
                      fallback={
                        <p role="status" className="text-muted-foreground">
                          {t('generic.loading', 'Loading…')}
                        </p>
                      }
                    >
                      <GuidelineMarkdown markdown={guideline} />
                    </Suspense>
                  </div>
                )}
              </section>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  )
}
