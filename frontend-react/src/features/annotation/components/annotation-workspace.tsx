import { lazy, type ReactNode, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { Example } from '@/features/dataset/types'
import type { Size } from '../bounding-box-geometry'
import type { useAnnotationDocuments } from '../hooks/use-annotation-documents'
import { useAnnotationPanels } from '../hooks/use-annotation-panels'
import { useAnnotationShortcuts } from '../hooks/use-annotation-shortcuts'
import type { useAutoLabeling } from '../hooks/use-auto-labeling'
import { defaultImageTone } from '../utils'
import { AnnotationImage } from './annotation-image'
import { AnnotationMediaLayout } from './annotation-media-layout'
import { AnnotationMetadataPanel } from './annotation-metadata-panel'
import { AnnotationNavigation } from './annotation-navigation'
import { AnnotationPanelButtons, AnnotationSidebar } from './annotation-sidebar'
import { AnnotationToolbar } from './annotation-toolbar'
import { ImageRegionDetailsPanel } from './image-region-side-panels'
import { ImageToneControls } from './image-tone-controls'

const AnnotationAudio = lazy(() => import('./annotation-audio'))

const wideScreenKey = 'doccano.annotation.wideScreen'

function readWideScreen() {
  try {
    return localStorage.getItem(wideScreenKey) === 'true'
  } catch {
    return false
  }
}

export function AnnotationWorkspace({
  guideline,
  username,
  workspace,
  autoLabeling,
  busy,
  error,
  onConfirm,
  onNavigate,
  actions,
  afterConfirmation,
  annotations,
  children,
  preview,
  media = 'text',
  showMediaSidebar = true,
  showSearch = true,
  clipContent = false,
}: {
  guideline: string
  username: string
  workspace: ReturnType<typeof useAnnotationDocuments>
  autoLabeling?: ReturnType<typeof useAutoLabeling>
  busy: boolean
  error?: string
  onConfirm: () => void
  onNavigate: () => void
  actions?: ReactNode
  afterConfirmation?: ReactNode
  annotations?: ReactNode
  children?: ReactNode
  preview?: ReactNode
  media?: 'image' | 'text' | 'audio'
  showMediaSidebar?: boolean
  showSearch?: boolean
  clipContent?: boolean
}) {
  const { t } = useTranslation()
  const { projectId, location, navigate, navigation, documents, example, total, progress } =
    workspace
  const [wideScreen, setWideScreen] = useState(readWideScreen)

  function toggleWideScreen() {
    const next = !wideScreen
    setWideScreen(next)
    try {
      localStorage.setItem(wideScreenKey, String(next))
    } catch {
      // Keep the selected width for this workspace when storage is unavailable.
    }
  }

  const [imageTone, setImageTone] = useState(defaultImageTone)
  const [metadataOpen, setMetadataOpen] = useState(false)
  const [loadedImage, setLoadedImage] = useState<{
    id: number
    filename: Example['filename']
    size: Size
  }>()
  const item = media === 'audio' ? 'audio clip' : media === 'image' ? 'image' : 'document'
  const itemLabel = t(`react.annotated-${media}`, item)
  const activeExample = documents.isError ? undefined : example
  const metadataPanel = activeExample && Object.keys(activeExample.meta ?? {}).length > 0 && (
    <AnnotationMetadataPanel
      meta={activeExample.meta}
      open={metadataOpen}
      onToggle={setMetadataOpen}
    />
  )
  const panels = useAnnotationPanels(Boolean(guideline.trim()))
  const imageSize =
    loadedImage &&
    loadedImage.id === activeExample?.id &&
    loadedImage.filename === activeExample.filename
      ? loadedImage.size
      : undefined
  const canNavigate = !busy && !documents.isFetching && !documents.isError && Boolean(total)
  const canConfirm = !busy && !documents.isFetching && Boolean(activeExample)
  const loadError = t('react.load-annotation-items-error', {
    defaultValue: 'Could not load {item}.',
    item: itemLabel,
  })
  const noItems = t('react.no-annotation-items', {
    defaultValue: 'No matching {item} found.',
    item: itemLabel,
  })
  const unavailableMessage = documents.isError
    ? loadError
    : documents.isPending
      ? t('generic.loading', 'Loading…')
      : noItems

  function changeLocation(update: Partial<typeof location>) {
    onNavigate()
    navigate({ ...location, ...update })
  }

  function move(page: number) {
    changeLocation({ page })
  }

  useAnnotationShortcuts({
    page: location.page,
    total,
    onMove: canNavigate ? move : undefined,
    onConfirm: canConfirm ? onConfirm : undefined,
  })

  const content = (
    <>
      {documents.isPending ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">
          {t('react.loading-annotation-item', {
            defaultValue: 'Loading {item}…',
            item: itemLabel,
          })}
        </p>
      ) : documents.isError ? (
        <div className="flex flex-wrap items-center gap-3 p-4">
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <Button variant="outline" size="sm" onClick={() => void documents.refetch()}>
            {t('react.retry', 'Retry')}
          </Button>
        </div>
      ) : !example ? (
        <p className="p-4 text-sm text-muted-foreground">{noItems}</p>
      ) : (
        <>
          {(annotations || error) && (
            <div className="grid gap-3 border-b p-4">
              {annotations}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
          )}
          {preview ??
            (media === 'audio' ? (
              <Suspense
                fallback={
                  <p role="status" className="p-4 text-sm text-muted-foreground">
                    {t('generic.loading', 'Loading…')}
                  </p>
                }
              >
                <AnnotationAudio key={example.id} example={example} />
              </Suspense>
            ) : media === 'image' ? (
              <AnnotationImage
                key={`${example.id}:${example.filename ?? ''}`}
                example={example}
                tone={imageTone}
                onSizeChange={(size) =>
                  setLoadedImage(
                    size ? { id: example.id, filename: example.filename, size } : undefined,
                  )
                }
              />
            ) : (
              <article
                aria-label={t('react.document-text', 'Document text')}
                className="min-h-48 p-4 leading-relaxed whitespace-pre-wrap wrap-anywhere sm:p-6"
              >
                {example.text || (
                  <span className="text-sm text-muted-foreground">
                    {t('react.this-document-has-no-text', 'This document has no text.')}
                  </span>
                )}
              </article>
            ))}
          {children}
        </>
      )}
    </>
  )

  return (
    <section
      className={`mx-auto grid w-full min-w-0 content-start gap-4 ${wideScreen ? '' : 'max-w-[1200px]'}`}
    >
      <Card className={`gap-0 py-0 ${clipContent ? 'overflow-clip' : ''}`}>
        <AnnotationToolbar
          wideScreen={wideScreen}
          onToggleWideScreen={toggleWideScreen}
          filters={location}
          showSearch={showSearch}
          busy={busy}
          onFilterChange={(filters) => changeLocation({ ...filters, page: 1 })}
          confirmation={{
            checked: activeExample?.is_confirmed,
            disabled: !canConfirm,
            onToggle: onConfirm,
          }}
          actions={actions}
          afterConfirmation={afterConfirmation}
          autoLabeling={autoLabeling}
          panelButtons={
            <AnnotationPanelButtons panels={panels} commentsAvailable={Boolean(activeExample)} />
          }
          navigation={
            <AnnotationNavigation
              page={location.page}
              total={total}
              disabled={!canNavigate}
              onMove={move}
            />
          }
        />
        {navigation.isError && (
          <div className="flex flex-wrap items-center gap-3 border-b p-4">
            <p role="alert" className="text-sm text-destructive">
              {loadError} {navigation.error.message}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (navigation.variables) {
                  onNavigate()
                  navigate(navigation.variables)
                }
              }}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        )}
        <p role="status" className="sr-only">
          {navigation.isPending && t('generic.loading', 'Loading…')}
        </p>
        <div
          className={`grid min-w-0 ${panels.sidebarOpen ? 'lg:grid-cols-[minmax(0,1fr)_minmax(16rem,32%)]' : ''}`}
        >
          <AnnotationSidebar
            panels={panels}
            guideline={guideline}
            progress={progress}
            projectId={projectId}
            exampleId={activeExample?.id}
            username={username}
            unavailableMessage={unavailableMessage}
            navigating={navigation.isPending}
          />
          <div aria-busy={navigation.isPending} className="min-w-0 lg:col-start-1 lg:row-start-1">
            {showMediaSidebar ? (
              <AnnotationMediaLayout
                sidebar={
                  media === 'text' ? (
                    metadataPanel
                  ) : media === 'image' ? (
                    <>
                      <details className="min-w-0">
                        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
                          {t('react.box-view-settings', 'Display settings')}
                        </summary>
                        <div className="grid gap-3 px-3 pb-3 text-sm">
                          <ImageToneControls tone={imageTone} onChange={setImageTone} />
                        </div>
                      </details>
                      <ImageRegionDetailsPanel
                        open
                        filename={activeExample?.upload_name}
                        imageSize={imageSize}
                      />
                      {metadataPanel}
                    </>
                  ) : (
                    <>
                      <details open className="min-w-0">
                        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
                          {t('react.audio-details', 'Audio details')}
                        </summary>
                        <dl className="grid gap-y-1.5 px-3 pb-3 text-sm">
                          <dt className="text-muted-foreground">
                            {t('react.filename', 'File name')}
                          </dt>
                          <dd className="wrap-anywhere">{activeExample?.upload_name || '—'}</dd>
                        </dl>
                      </details>
                      {metadataPanel}
                    </>
                  )
                }
              >
                <div className="min-w-0">{content}</div>
              </AnnotationMediaLayout>
            ) : (
              content
            )}
          </div>
        </div>
      </Card>
    </section>
  )
}
