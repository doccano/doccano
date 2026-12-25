import { useTranslation } from 'react-i18next'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { Button } from '@/components/ui/button'
import { matchesShortcut, shortcut } from '../../utils'
import { overlaps, readTextSelection, type SpanOffsets } from './offsets'
import { AnnotationOverlay } from './annotation-overlay'
import { LabelMenu } from './label-menu'
import type { Entity, Label, Menu, Position, Relation } from './types'
import { useAnnotatorLayout } from './use-annotator-layout'

export type AnnotatorEdit =
  | { kind: 'spans'; action: 'add'; fields: SpanOffsets & { label: number } }
  | { kind: 'spans'; action: 'update'; id: number; fields: { label: number } }
  | { kind: 'relations'; action: 'add'; fields: Omit<Relation, 'id'> }
  | { kind: 'relations'; action: 'update'; id: number; fields: { type: number } }
  | { kind: 'spans' | 'relations'; action: 'remove'; id: number }

export function VAnnotator({
  text,
  entities,
  entityLabels,
  relations = [],
  relationLabels = [],
  relationEnabled = false,
  entityName = 'span',
  allowOverlapping = false,
  graphemeMode = false,
  rtl = false,
  busy = false,
  onEdit,
}: {
  text: string
  entities: Entity[]
  entityLabels: Label[]
  relations?: Relation[]
  relationLabels?: Label[]
  relationEnabled?: boolean
  entityName?: 'span' | 'slot'
  allowOverlapping?: boolean
  graphemeMode?: boolean
  rtl?: boolean
  busy?: boolean
  onEdit: (edit: AnnotatorEdit) => Promise<void>
}) {
  const { t } = useTranslation()
  const entityTitle = entityName === 'slot' ? 'Slot' : 'Span'
  const annotatorRef = useRef<HTMLElement>(null)
  const { surface, source, offsets, textStyle, overlay } = useAnnotatorLayout({
    text,
    entities,
    relations,
    graphemeMode,
    rtl,
  })
  const pointerStart = useRef<(Position & { offset: number }) | null>(null)
  const [menu, setMenu] = useState<Menu>()
  const [error, setError] = useState('')
  const [relationMode, setRelationMode] = useState(false)
  const [from, setFrom] = useState<number>()
  const [entityPreset, setEntityPreset] = useState<number>()
  const [relationPreset, setRelationPreset] = useState<number>()
  const closeMenu = useCallback(() => setMenu(undefined), [])

  function changeMode(nextRelationMode: boolean) {
    setRelationMode(nextRelationMode)
    setFrom(undefined)
    closeMenu()
  }

  async function save(edit: AnnotatorEdit) {
    if (busy) return
    try {
      await onEdit(edit)
      closeMenu()
      setError('')
    } catch {
      // The caller reports persistence errors. Keep the active menu available for retry.
    }
  }

  function textOffsetAt(x: number, y: number) {
    const node = source.current?.firstChild
    const caret = document.caretPositionFromPoint?.(x, y)
    if (caret?.offsetNode === node) return caret?.offset
    const range = document.caretRangeFromPoint?.(x, y)
    if (range?.startContainer === node) return range?.startOffset
  }

  function addSelection(event: PointerEvent | KeyboardEvent) {
    if (busy || relationMode || !source.current || !entityLabels.length) return
    let selection = readTextSelection(source.current)
    if ('pointerType' in event) {
      const anchor = pointerStart.current
      pointerStart.current = null
      if (
        !selection &&
        anchor &&
        Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) >= 3
      ) {
        const end = textOffsetAt(event.clientX, event.clientY)
        if (end !== undefined && end !== anchor.offset) {
          selection = [Math.min(anchor.offset, end), Math.max(anchor.offset, end)]
        }
      }
    }
    if (!selection) return
    const rect = window.getSelection()?.getRangeAt(0).getBoundingClientRect()
    const start = offsets.toStored(selection[0])
    const end = offsets.toStored(selection[1])
    if (start === undefined || end === undefined) {
      setError('Select complete characters.')
      return
    }
    const range = { start_offset: start, end_offset: end }
    if (!allowOverlapping && entities.some((entity) => overlaps(entity, range))) {
      setError('This selection overlaps an existing span.')
      return
    }
    window.getSelection()?.removeAllRanges()
    setError('')
    if (entityPreset !== undefined && entityLabels.some(({ id }) => id === entityPreset)) {
      void save({ kind: 'spans', action: 'add', fields: { ...range, label: entityPreset } })
    } else {
      setMenu({
        kind: 'new-span',
        offsets: range,
        x: 'clientX' in event ? event.clientX : (rect?.left ?? 0),
        y: 'clientY' in event ? event.clientY : (rect?.bottom ?? 0),
      })
    }
  }

  function entityClick(entity: Entity, point: Position) {
    if (busy) return
    if (!relationMode) {
      setMenu({ ...point, kind: 'span', id: entity.id, current: entity.label })
      return
    }
    if (from === undefined || !entities.some(({ id }) => id === from)) {
      setFrom(entity.id)
    } else if (from === entity.id) {
      setFrom(undefined)
    } else {
      setFrom(undefined)
      if (relationPreset !== undefined && relationLabels.some(({ id }) => id === relationPreset)) {
        void save({
          kind: 'relations',
          action: 'add',
          fields: { from_id: from, to_id: entity.id, type: relationPreset },
        })
      } else {
        setMenu({ ...point, kind: 'new-relation', from, to: entity.id })
      }
    }
  }

  function choose(label: number) {
    if (!menu) return
    switch (menu.kind) {
      case 'new-span':
        void save({ kind: 'spans', action: 'add', fields: { ...menu.offsets, label } })
        return
      case 'span':
        void save({ kind: 'spans', action: 'update', id: menu.id, fields: { label } })
        return
      case 'new-relation':
        void save({
          kind: 'relations',
          action: 'add',
          fields: { from_id: menu.from, to_id: menu.to, type: label },
        })
        return
      case 'relation':
        void save({ kind: 'relations', action: 'update', id: menu.id, fields: { type: label } })
    }
  }

  function deleteAnnotation() {
    if (!menu || !('id' in menu)) return
    if (
      menu.kind === 'span' &&
      relations.some(({ from_id, to_id }) => from_id === menu.id || to_id === menu.id) &&
      !window.confirm('Delete this span and its relations?')
    )
      return
    void save({ kind: menu.kind === 'span' ? 'spans' : 'relations', action: 'remove', id: menu.id })
  }

  const activeLabels = relationMode ? relationLabels : entityLabels
  const preset = relationMode ? relationPreset : entityPreset
  const choosePreset = relationMode ? setRelationPreset : setEntityPreset
  const menuLabels =
    menu?.kind === 'relation' || menu?.kind === 'new-relation' ? relationLabels : entityLabels

  useEffect(() => {
    const annotator = annotatorRef.current
    if (!annotator || busy) return
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, button, [contenteditable]'))
      )
        return
      const label = activeLabels.find((label) => matchesShortcut(event, label))
      if (!label) return
      event.preventDefault()
      if (relationMode)
        setRelationPreset((current) => (current === label.id ? undefined : label.id))
      else setEntityPreset((current) => (current === label.id ? undefined : label.id))
    }
    annotator.addEventListener('keydown', onKeyDown)
    return () => annotator.removeEventListener('keydown', onKeyDown)
  }, [activeLabels, busy, relationMode])

  return (
    <section
      ref={annotatorRef}
      className="grid gap-3 p-4 sm:p-6"
      aria-label={t('react.text-annotator', 'Text annotator')}
    >
      <div className="flex flex-wrap items-center gap-2">
        {relationEnabled && (
          <div
            role="group"
            aria-label={t('react.annotation-mode', 'Annotation mode')}
            className="flex gap-1"
          >
            <Button
              size="sm"
              type="button"
              variant="outline"
              disabled={busy}
              aria-pressed={!relationMode}
              onClick={() => changeMode(false)}
            >
              {t('react.span', 'Span')}
            </Button>
            <Button
              size="sm"
              type="button"
              variant="outline"
              disabled={busy || !relationLabels.length}
              aria-pressed={relationMode}
              onClick={() => changeMode(true)}
            >
              {t('react.relation', 'Relation')}
            </Button>
          </div>
        )}
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label={
            relationMode
              ? t('react.relation-presets', 'Relation presets')
              : `${entityTitle} presets`
          }
        >
          {activeLabels.map((label) => (
            <Button
              key={label.id}
              size="sm"
              type="button"
              disabled={busy}
              variant={preset === label.id ? 'secondary' : 'ghost'}
              aria-pressed={preset === label.id}
              onClick={() => choosePreset(preset === label.id ? undefined : label.id)}
            >
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: label.background_color }}
              />
              {label.text}
              {shortcut(label) && (
                <kbd className="rounded border px-1 text-xs">{shortcut(label)}</kbd>
              )}
            </Button>
          ))}
        </div>
      </div>
      {(relationMode || !entityLabels.length || entityName === 'slot') && (
        <p role="status" className="text-sm text-muted-foreground">
          {relationMode
            ? from === undefined
              ? t('react.select-the-source-span', 'Select the source span.')
              : t('react.select-the-destination-span', 'Select the destination span.')
            : entityLabels.length
              ? t('react.select-text-to-annotate-it', 'Select text to annotate it.')
              : `Create a ${entityName} label before annotating text.`}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div ref={surface} className="relative min-w-0 rounded-md bg-muted">
        <p
          ref={source}
          dir={rtl ? 'rtl' : 'auto'}
          tabIndex={0}
          aria-label={t('react.document-text', 'Document text')}
          className="min-h-32 cursor-text px-4 text-base whitespace-pre-wrap wrap-anywhere select-text"
          style={textStyle}
          onPointerDown={(event) => {
            pointerStart.current = null
            if (event.pointerType !== 'mouse' || event.button !== 0 || relationMode || busy) return
            const { clientX: x, clientY: y } = event
            const offset = textOffsetAt(x, y)
            if (offset !== undefined) pointerStart.current = { x, y, offset }
          }}
          onPointerCancel={() => {
            pointerStart.current = null
          }}
          onPointerUp={addSelection}
          onKeyUp={(event) => {
            if (event.key === 'Enter' || event.shiftKey) addSelection(event)
          }}
        >
          {text}
        </p>
        <AnnotationOverlay
          layout={overlay}
          text={text}
          entityTitle={entityTitle}
          entityLabels={entityLabels}
          relationLabels={relationLabels}
          relationMode={relationMode}
          from={from}
          busy={busy}
          rtl={rtl}
          onSpanActivate={entityClick}
          onOpenMenu={setMenu}
        />
      </div>
      {menu && (
        <LabelMenu
          menu={menu}
          labels={menuLabels}
          busy={busy}
          onChoose={choose}
          onDelete={deleteAnnotation}
          onClose={closeMenu}
        />
      )}
    </section>
  )
}
