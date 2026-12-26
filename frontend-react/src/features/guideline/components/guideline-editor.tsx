import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CreateLink,
  DiffSourceToggleWrapper,
  InsertCodeBlock,
  InsertImage,
  InsertTable,
  InsertThematicBreak,
  ListsToggle,
  MDXEditor,
  Separator,
  UndoRedo,
  codeBlockPlugin,
  codeMirrorPlugin,
  diffSourcePlugin,
  headingsPlugin,
  imagePlugin,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  quotePlugin,
  tablePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
} from '@mdxeditor/editor'
import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { projectDetailsKey } from '@/features/projects/api/projects-api'
import { updateProjectGuideline } from '../api/guideline-api'
import type { ProjectDetails } from '@/features/projects/types'
import '@mdxeditor/editor/style.css'
import './guideline-editor.css'

const plugins = [
  headingsPlugin(),
  listsPlugin(),
  quotePlugin(),
  linkPlugin(),
  linkDialogPlugin(),
  imagePlugin(),
  tablePlugin(),
  thematicBreakPlugin(),
  codeBlockPlugin(),
  codeMirrorPlugin({ codeBlockLanguages: { '': 'Plain text' } }),
  markdownShortcutPlugin(),
  diffSourcePlugin(),
  toolbarPlugin({
    toolbarContents: () => (
      <DiffSourceToggleWrapper options={['rich-text', 'source']}>
        <UndoRedo />
        <Separator />
        <BlockTypeSelect />
        <BoldItalicUnderlineToggles options={['Bold', 'Italic']} />
        <ListsToggle />
        <Separator />
        <CreateLink />
        <InsertImage />
        <InsertTable />
        <InsertCodeBlock />
        <InsertThematicBreak />
      </DiffSourceToggleWrapper>
    ),
  }),
]

export default function GuidelineEditor({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [initialMarkdown] = useState(project.guideline)
  const [draft, setDraft] = useState(initialMarkdown)
  const [saved, setSaved] = useState(initialMarkdown)
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const { mutate, isPending, isError, error, reset } = useMutation({
    mutationFn: (guideline: string) => updateProjectGuideline(project.id, guideline),
    onSuccess: (updated) => {
      setSaved(updated.guideline)
      queryClient.setQueryData<{ project: ProjectDetails; isProjectAdmin: boolean }>(
        projectDetailsKey(project.id),
        (current) =>
          current && { ...current, project: { ...current.project, guideline: updated.guideline } },
      )
    },
  })
  const dirty = draft !== saved

  useEffect(() => {
    const root = document.documentElement
    const syncTheme = () => setIsDark(root.classList.contains('dark'))
    const observer = new MutationObserver(syncTheme)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    syncTheme()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!dirty || isPending || isError) return
    const timer = window.setTimeout(() => mutate(draft), 1000)
    return () => window.clearTimeout(timer)
  }, [dirty, draft, isPending, isError, mutate])

  useEffect(() => {
    if (!dirty && !isPending) return
    const warnOnLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warnOnLeave)
    return () => window.removeEventListener('beforeunload', warnOnLeave)
  }, [dirty, isPending])

  return (
    <Card className="min-w-0 gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{t('guideline.guideline', 'Guideline')}</h1>
        <span role="status" className="text-sm text-muted-foreground">
          {isPending
            ? t('react.saving', 'Saving…')
            : isError
              ? t('react.save-failed', 'Save failed')
              : dirty
                ? t('react.unsaved-changes', 'Unsaved changes')
                : t('react.saved', 'Saved')}
        </span>
      </div>
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      <MDXEditor
        className={isDark ? 'guideline-editor dark-theme' : 'guideline-editor'}
        contentEditableClassName="guideline-editor-content"
        markdown={initialMarkdown}
        placeholder={t('react.write-the-project-guideline', 'Write the project guideline…')}
        plugins={plugins}
        trim={false}
        suppressHtmlProcessing
        onChange={(markdown, initialMarkdownNormalize) => {
          if (initialMarkdownNormalize) return
          setDraft(markdown)
          if (isError && markdown !== draft) reset()
        }}
      />
    </Card>
  )
}
