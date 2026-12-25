import { Hand, MousePointer2, Pentagon, SquarePlus } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Example } from '@/features/dataset/types'
import type { ProjectLabel } from '@/features/labels/types'
import { mediaSource } from '@/utils/media-source'
import type { Size } from '../bounding-box-geometry'
import { isValidRegion, moveRegions } from '../image-region-geometry'
import { isValidPolygon } from '../segmentation-geometry'
import type { useImageRegionEdits } from '../hooks/use-image-region-edits'
import type {
  ImageRegion,
  RegionAppearance,
  RegionEdit,
  RegionGeometry,
  RegionTool,
} from '../types'
import { useImageRegionShortcuts } from '../hooks/use-image-region-shortcuts'
import { AnnotationMediaLayout } from './annotation-media-layout'
import { ImageRegionCanvas, type RegionViewControls } from './image-region-canvas'
import { ImageRegionListPanel } from './image-region-list-panel'
import {
  ImageRegionDetailsPanel,
  ImageRegionDisplayPanel,
  ImageRegionLabelsPanel,
} from './image-region-side-panels'

const coordinates = ['x', 'y', 'width', 'height'] as const
export type RegionPanel = 'display' | 'labels' | 'boxes' | 'image' | 'metadata'

function toggleItem<T>(items: Set<T>, item: T) {
  const next = new Set(items)
  if (next.has(item)) next.delete(item)
  else next.add(item)
  return next
}

export function ImageRegionEditor({
  example,
  segmentation,
  labels,
  boxes,
  edits,
  busy,
  openPanels,
  onPanelToggle,
  showBoxes,
  setShowBoxes,
  appearance,
  setAppearance,
  metadataPanel,
}: {
  example: Example
  segmentation: boolean
  labels: ProjectLabel[]
  boxes: ImageRegion[]
  edits: ReturnType<typeof useImageRegionEdits>
  busy: boolean
  openPanels: Record<RegionPanel, boolean>
  onPanelToggle: (panel: RegionPanel, open: boolean) => void
  showBoxes: boolean
  setShowBoxes: (show: boolean) => void
  appearance: RegionAppearance
  setAppearance: (appearance: RegionAppearance) => void
  metadataPanel: ReactNode
}) {
  const { t } = useTranslation()
  const editor = useRef<HTMLDivElement>(null)
  const canvas = useRef<RegionViewControls>(null)
  const [tool, setTool] = useState<RegionTool>('draw')
  const [labelId, setLabelId] = useState<number>()
  const [selection, setSelection] = useState(new Set<string>())
  const [hidden, setHidden] = useState(new Set<string>())
  const [hiddenLabels, setHiddenLabels] = useState(new Set<number>())
  const [imageSize, setImageSize] = useState<Size>()
  const labelsById = new Map(labels.map((label) => [label.id, label]))
  const byId = new Map(boxes.map((box) => [box.uuid, box]))
  const counts = new Map<number, number>()
  for (const box of boxes) counts.set(box.label, (counts.get(box.label) ?? 0) + 1)

  const label = labelId !== undefined && labelsById.has(labelId) ? labelId : labels[0]?.id
  const selectedBoxes = boxes.filter((box) => selection.has(box.uuid))
  const selected = new Set(selectedBoxes.map(({ uuid }) => uuid))
  const editable = selectedBoxes.filter(({ uuid }) => !edits.locked.has(uuid))
  const visible = showBoxes
    ? boxes.filter(
        (box) =>
          !hidden.has(box.uuid) &&
          !hiddenLabels.has(box.label) &&
          (!('points' in box) || isValidPolygon(box.points)),
      )
    : []
  const unknown = t('react.unknown-label', 'Unknown label')
  const selectedLabel = selected.size === 1 ? labelsById.get(selectedBoxes[0].label) : undefined

  function labelStyle(id: number) {
    const label = labelsById.get(id)
    return { color: label?.background_color || '#3b82f6', name: label?.text ?? unknown }
  }

  function pick(uuid?: string, additive = false) {
    if (uuid !== undefined) setTool('edit')
    if (additive && uuid === undefined) return
    setSelection((current) =>
      uuid === undefined ? new Set() : additive ? toggleItem(current, uuid) : new Set([uuid]),
    )
  }

  function save(changes: RegionEdit[], selectAdded = false) {
    if (busy || changes.length === 0) return
    return edits
      .edit(changes)
      .then((added) => {
        if (selectAdded && added.length) {
          setSelection((current) =>
            current === selection ? new Set(added.map(({ uuid }) => uuid)) : current,
          )
        }
        return added
      })
      .catch(() => {
        // The workspace renders the save error and the cache retains completed edits.
      })
  }

  async function updateGeometry(updates: (RegionGeometry & { uuid: string })[]) {
    if (!imageSize) return
    const changes: RegionEdit[] = []
    for (const update of updates) {
      const before = byId.get(update.uuid)
      if (!before || edits.locked.has(before.uuid) || !isValidRegion(update, imageSize)) continue
      if ('points' in before && 'points' in update) {
        if (
          update.points.length !== before.points.length ||
          update.points.some((value, index) => value !== before.points[index])
        ) {
          changes.push({ action: 'update', uuid: before.uuid, region: { points: update.points } })
        }
      } else if ('x' in before && 'x' in update) {
        const region = Object.fromEntries(
          coordinates
            .filter((field) => update[field] !== before[field])
            .map((field) => [field, update[field]]),
        )
        if (Object.keys(region).length)
          changes.push({ action: 'update', uuid: before.uuid, region })
      }
    }
    await save(changes)
  }

  function duplicate() {
    if (!imageSize || !selectedBoxes.length) return
    const originals = selectedBoxes.filter(
      (box) => !('points' in box) || isValidPolygon(box.points),
    )
    const copies = moveRegions(originals, { x: 12, y: 12 }, imageSize)
    save(
      copies.flatMap((region, index) =>
        isValidRegion(region, imageSize)
          ? [{ action: 'add', region: { ...region, label: originals[index].label } }]
          : [],
      ),
      true,
    )
  }

  function remove() {
    save(editable.map(({ uuid }) => ({ action: 'remove', uuid })))
  }

  function changeTool(next: RegionTool) {
    setTool(next)
    if (next === 'draw') setSelection(new Set())
  }

  function selectAll() {
    setTool('edit')
    setSelection(new Set(boxes.map(({ uuid }) => uuid)))
  }

  function history(type: 'undo' | 'redo') {
    if (busy || !(type === 'undo' ? edits.canUndo : edits.canRedo)) return
    void edits[type]().catch(() => {})
  }

  function clearSelection() {
    setSelection(new Set())
  }

  function toggleLocks() {
    edits.toggleLocks([...selected])
  }

  function toggleRegions() {
    setShowBoxes(!showBoxes)
  }

  function relabel(label: number) {
    save(
      editable
        .filter((box) => box.label !== label)
        .map(({ uuid }) => ({ action: 'update', uuid, region: { label } })),
    )
  }

  const temporaryPan = useImageRegionShortcuts({
    editor,
    canvas,
    busy,
    canPan: Boolean(imageSize),
    canDraw: label !== undefined,
    labels,
    onLabelSelect: setLabelId,
    onChangeTool: changeTool,
    onHistory: history,
    onToggleNames: () => setAppearance({ ...appearance, names: !appearance.names }),
    onToggleRegions: toggleRegions,
    onSelectAll: boxes.length ? selectAll : undefined,
    onDuplicate: selected.size && imageSize ? duplicate : undefined,
    onToggleLocks: selected.size ? toggleLocks : undefined,
    onRemove: editable.length ? remove : undefined,
    onClearSelection: selected.size ? clearSelection : undefined,
  })

  const tools = [
    {
      id: 'draw',
      text: segmentation
        ? t('react.polygon-draw', 'Draw polygon')
        : t('react.box-draw', 'Draw box'),
      icon: segmentation ? Pentagon : SquarePlus,
    },
    {
      id: 'edit',
      text: segmentation
        ? t('react.polygon-select', 'Select polygons')
        : t('react.box-select', 'Select boxes'),
      icon: MousePointer2,
    },
    {
      id: 'pan',
      text: t('react.canvas-pan', 'Pan image'),
      icon: Hand,
    },
  ] as const

  return (
    <AnnotationMediaLayout
      ref={editor}
      aria-busy={busy}
      sidebar={
        <>
          <ImageRegionDisplayPanel
            open={openPanels.display}
            onToggle={(open) => onPanelToggle('display', open)}
            appearance={appearance}
            onAppearanceChange={setAppearance}
          />
          <ImageRegionLabelsPanel
            open={openPanels.labels}
            onToggle={(open) => onPanelToggle('labels', open)}
            labels={labels}
            label={label}
            counts={counts}
            hiddenLabels={hiddenLabels}
            labelStyle={labelStyle}
            busy={busy}
            onLabelSelect={setLabelId}
            onLabelVisibilityToggle={(id) => setHiddenLabels((current) => toggleItem(current, id))}
          />
          <ImageRegionListPanel
            open={openPanels.boxes}
            onToggle={(open) => onPanelToggle('boxes', open)}
            boxes={boxes}
            segmentation={segmentation}
            labels={labels}
            labelStyle={labelStyle}
            selected={selected}
            selectedLabel={selectedLabel?.id}
            locked={edits.locked}
            editableCount={editable.length}
            canDuplicate={Boolean(imageSize)}
            hidden={hidden}
            showBoxes={showBoxes}
            busy={busy}
            onSelectAll={selectAll}
            onClearSelection={clearSelection}
            onRelabel={relabel}
            onToggleLocks={toggleLocks}
            onDuplicate={duplicate}
            onRemove={remove}
            onPick={pick}
            onRegionVisibilityToggle={(uuid) => setHidden((current) => toggleItem(current, uuid))}
            onToggleRegions={toggleRegions}
          />
          <ImageRegionDetailsPanel
            open={openPanels.image}
            onToggle={(open) => onPanelToggle('image', open)}
            filename={example.upload_name}
            imageSize={imageSize}
          />
          {metadataPanel}
        </>
      }
    >
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)]">
        <div
          className="flex flex-col items-center gap-1 border-r bg-card px-1.5 py-2"
          role="group"
          aria-label={t('react.box-tools', 'Box tools')}
        >
          {tools.map(({ id, text, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              size="icon-sm"
              variant={tool === id ? 'secondary' : 'ghost'}
              aria-label={text}
              title={text}
              aria-pressed={tool === id}
              disabled={busy || (id === 'draw' && label === undefined)}
              aria-keyshortcuts={id === 'draw' ? 'R' : id === 'edit' ? 'V' : undefined}
              onClick={(event) => {
                changeTool(id)
                if (event.detail > 0) canvas.current?.focus()
              }}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
            </Button>
          ))}
        </div>
        <ImageRegionCanvas
          ref={canvas}
          segmentation={segmentation}
          key={example.filename}
          src={mediaSource(example.filename)}
          alt={example.upload_name || `Image #${example.id}`}
          boxes={visible}
          selected={selected}
          locked={edits.locked}
          label={label}
          tool={tool}
          temporaryPan={temporaryPan}
          disabled={busy}
          appearance={appearance}
          labelStyle={labelStyle}
          onPick={pick}
          onAdd={async (region) => Boolean((await save([{ action: 'add', region }], true))?.length)}
          onUpdate={updateGeometry}
          onImageSize={setImageSize}
        />
      </div>
    </AnnotationMediaLayout>
  )
}
