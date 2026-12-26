import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  clamp,
  containsPoint,
  drawBox,
  fitBox,
  inImage,
  resizeBox,
  resizeHandles,
  type Point,
  type ResizeHandle,
  type Size,
} from '../bounding-box-geometry'
import type {
  BoundingBox,
  BoxGeometry,
  ImageRegion,
  RegionAppearance,
  RegionFields,
  RegionGeometry,
  RegionTool,
  Segment,
} from '../types'
import { boxToViewport, imageToViewport, moveRegions } from '../image-region-geometry'
import {
  insertPolygonVertex,
  isValidPolygon,
  movePolygonVertex,
  polygonContainsPoint,
  polygonEdgeAt,
  removePolygonVertex,
} from '../segmentation-geometry'
import { useImageRegionViewportSize } from '../hooks/use-image-region-viewport-size'
import { useImageViewport, type ImageView } from '../hooks/use-image-viewport'
import { imageToneFilter } from '../utils'
import { ImageRegionCanvasStatus } from './image-region-canvas-status'
import { ImageRegionOverlay } from './image-region-overlay'

export type RegionViewControls = {
  focus: () => void
  fitToScreen: () => void
  zoomIn: () => void
  zoomOut: () => void
}
type Draft = RegionFields & { uuid?: string }
type KeyboardMove = { keys: Set<string>; regions: (RegionFields & { uuid: string })[] }
type Gesture = { pointer: number; origin: Point } & (
  | { type: 'pan'; view: ImageView; temporary: boolean }
  | { type: 'draw'; start: Point; label: number; hits: ImageRegion[] }
  | { type: 'polygon-point'; point: Point }
  | { type: 'vertex'; polygon: Segment; index: number }
  | {
      type: 'pick'
      hits: ImageRegion[]
      additive: boolean
      target?: ImageRegion
      edge?: number
      moving: ImageRegion[]
    }
  | { type: 'resize'; box: BoundingBox; handle: ResizeHandle }
)

const dragThreshold = 3
const resizeHandleRadius = 5
const arrowOffsets = new Map<string, Point>([
  ['ArrowUp', { x: 0, y: -1 }],
  ['ArrowDown', { x: 0, y: 1 }],
  ['ArrowLeft', { x: -1, y: 0 }],
  ['ArrowRight', { x: 1, y: 0 }],
])

function delta(from: Point, to: Point, scale = 1): Point {
  return { x: (to.x - from.x) / scale, y: (to.y - from.y) / scale }
}

function handlePositions(box: BoxGeometry, screen: Size) {
  const keepSmallBoxHandlesVisible = (center: number, length: number, available: number) =>
    length < 24 && center >= 0 && center <= available
      ? clamp(center, 12 + resizeHandleRadius, available - 12 - resizeHandleRadius)
      : center
  const center = {
    x: keepSmallBoxHandlesVisible(box.x + box.width / 2, box.width, screen.width),
    y: keepSmallBoxHandlesVisible(box.y + box.height / 2, box.height, screen.height),
  }
  const halfWidth = Math.max(box.width / 2, 12)
  const halfHeight = Math.max(box.height / 2, 12)
  return resizeHandles.map((handle) => ({
    handle,
    x: center.x + (handle.includes('w') ? -halfWidth : handle.includes('e') ? halfWidth : 0),
    y: center.y + (handle.includes('n') ? -halfHeight : handle.includes('s') ? halfHeight : 0),
  }))
}

export function ImageRegionCanvas({
  ref,
  segmentation,
  src,
  alt,
  boxes,
  selected,
  locked,
  label,
  tool,
  temporaryPan,
  disabled,
  appearance,
  labelStyle,
  onPick,
  onAdd,
  onUpdate,
  onImageSize,
}: {
  ref?: Ref<RegionViewControls>
  segmentation: boolean
  src?: string
  alt: string
  boxes: ImageRegion[]
  selected: Set<string>
  locked: Set<string>
  label?: number
  tool: RegionTool
  temporaryPan: boolean
  disabled: boolean
  appearance: RegionAppearance
  labelStyle: (label: number) => { color: string; name: string }
  onPick: (uuid?: string, additive?: boolean) => void
  onAdd: (region: RegionFields) => Promise<boolean>
  onUpdate: (boxes: (RegionGeometry & { uuid: string })[]) => Promise<void>
  onImageSize: (size: Size) => void
}) {
  const { t } = useTranslation()
  const viewport = useRef<HTMLDivElement>(null)
  const statusBar = useRef<HTMLElement>(null)
  const gesture = useRef<Gesture>(null)
  const keyboardMove = useRef<KeyboardMove>(null)
  const { verticalInset, screen } = useImageRegionViewportSize(viewport, statusBar)
  const [image, setImage] = useState<Size>()
  const [failed, setFailed] = useState(false)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [polygonDraft, setPolygonDraft] = useState<number[]>([])
  const [draftPointer, setDraftPointer] = useState<Point>()
  const [selectedVertex, setSelectedVertex] = useState<{
    uuid: string
    index: number
    point: Point
  }>()
  const [cursor, setCursor] = useState('')
  const { ready, current, origin, pan, zoom } = useImageViewport(
    viewport,
    screen,
    failed ? undefined : image,
    () => Boolean(gesture.current),
  )
  const panning = tool === 'pan' || temporaryPan

  useImperativeHandle(ref, () => ({
    focus: () => viewport.current?.focus({ preventScroll: true }),
    fitToScreen: zoom.onFit,
    zoomIn: zoom.onIn,
    zoomOut: zoom.onOut,
  }))

  const onWindowBlur = useEffectEvent(() => commitKeyboardMove())

  useEffect(() => {
    const handleBlur = () => onWindowBlur()
    window.addEventListener('blur', handleBlur)
    return () => window.removeEventListener('blur', handleBlur)
  }, [])

  const selectedRegion =
    selected.size === 1 ? boxes.find((box) => selected.has(box.uuid)) : undefined
  const selectedBox = selectedRegion && 'x' in selectedRegion ? selectedRegion : undefined
  const selectedPolygon = selectedRegion && 'points' in selectedRegion ? selectedRegion : undefined
  const editablePolygon =
    selectedPolygon && tool === 'edit' && !locked.has(selectedPolygon.uuid) && !disabled
      ? selectedPolygon
      : undefined
  const selectedPreview =
    selectedRegion && drafts.findLast(({ uuid }) => uuid === selectedRegion.uuid)
  const handles =
    selectedBox && tool === 'edit' && !locked.has(selectedBox.uuid) && image
      ? handlePositions(
          boxToViewport(
            selectedPreview && 'x' in selectedPreview
              ? selectedPreview
              : fitBox(selectedBox, image),
            origin,
            current.scale,
          ),
          screen,
        )
      : []

  function vertexAt(point: Point, points: number[]) {
    let nearest = 8
    let hit: number | undefined
    for (let index = 0; index < points.length; index += 2) {
      const at = imageToViewport({ x: points[index], y: points[index + 1] }, origin, current.scale)
      const distance = Math.hypot(at.x - point.x, at.y - point.y)
      if (distance < nearest) {
        nearest = distance
        hit = index
      }
    }
    return hit
  }

  function selectVertex(polygon: Segment, index: number) {
    setSelectedVertex({
      uuid: polygon.uuid,
      index,
      point: { x: polygon.points[index], y: polygon.points[index + 1] },
    })
  }

  function removeVertex(polygon: Segment, index: number) {
    const points = removePolygonVertex(polygon.points, index)
    if (!points) return
    setSelectedVertex(undefined)
    void onUpdate([{ uuid: polygon.uuid, points }])
  }

  async function finishPolygon() {
    if (disabled || label === undefined || !isValidPolygon(polygonDraft)) return
    if (await onAdd({ points: polygonDraft, label })) {
      setPolygonDraft((current) => (current === polygonDraft ? [] : current))
    }
  }

  function addPolygonPoint(point: Point) {
    if (
      polygonDraft.length >= 6 &&
      Math.hypot(point.x - polygonDraft[0], point.y - polygonDraft[1]) * current.scale <= 8
    ) {
      void finishPolygon()
      return
    }
    if (point.x === polygonDraft.at(-2) && point.y === polygonDraft.at(-1)) return
    setPolygonDraft([...polygonDraft, point.x, point.y])
  }

  function position(event: PointerEvent<HTMLDivElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function handleAt(point: Point) {
    return handles.find((handle) => Math.hypot(handle.x - point.x, handle.y - point.y) <= 8)
  }

  function hitsAt(point: Point) {
    const imagePoint = delta(origin, point, current.scale)
    const tolerance = 2 / current.scale
    return boxes
      .filter((region) =>
        'points' in region
          ? polygonContainsPoint(region.points, imagePoint) ||
            polygonEdgeAt(region.points, imagePoint, tolerance) !== undefined
          : containsPoint(region, imagePoint, tolerance),
      )
      .reverse()
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (
      !image ||
      !ready ||
      gesture.current ||
      keyboardMove.current ||
      ![0, 1].includes(event.button)
    )
      return
    const point = position(event)
    const base = { pointer: event.pointerId, origin: point }
    if (panning || event.button === 1) {
      event.preventDefault()
      gesture.current = {
        ...base,
        type: 'pan',
        view: current,
        temporary: temporaryPan && tool !== 'pan' && event.button === 0,
      }
      setCursor('grabbing')
    } else {
      if (disabled) return
      const additive = event.shiftKey || event.ctrlKey || event.metaKey
      const handle = additive ? undefined : handleAt(point)
      const vertex =
        !additive && editablePolygon ? vertexAt(point, editablePolygon.points) : undefined
      const hits = hitsAt(point)
      const imagePoint = delta(origin, point, current.scale)
      const bounded = inImage(imagePoint, image)
      if (handle && selectedBox) {
        gesture.current = { ...base, type: 'resize', box: selectedBox, handle: handle.handle }
      } else if (vertex !== undefined && editablePolygon) {
        selectVertex(editablePolygon, vertex)
        gesture.current = { ...base, type: 'vertex', polygon: editablePolygon, index: vertex }
      } else if (
        !additive &&
        tool === 'draw' &&
        label !== undefined &&
        imagePoint.x === bounded.x &&
        imagePoint.y === bounded.y
      ) {
        gesture.current = segmentation
          ? { ...base, type: 'polygon-point', point: bounded }
          : { ...base, type: 'draw', start: bounded, label, hits }
      } else {
        const edge =
          !additive && editablePolygon
            ? polygonEdgeAt(editablePolygon.points, imagePoint, 6 / current.scale)
            : undefined
        const target =
          edge !== undefined
            ? editablePolygon
            : (hits.find((box) => selected.has(box.uuid)) ?? hits[0])
        const movable = target && tool === 'edit' && !additive && !locked.has(target.uuid)
        const group = !movable
          ? []
          : selected.has(target.uuid)
            ? boxes.filter((box) => selected.has(box.uuid) && !locked.has(box.uuid))
            : [target]
        setSelectedVertex(undefined)
        gesture.current = { ...base, type: 'pick', hits, additive, target, edge, moving: group }
      }
    }
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function draftFor(active: Gesture, point: Point, size: Size): Draft[] {
    const movement = delta(active.origin, point, current.scale)
    switch (active.type) {
      case 'draw':
        return [
          {
            ...drawBox(active.start, inImage(delta(origin, point, current.scale), size)),
            label: active.label,
          },
        ]
      case 'resize':
        return [
          {
            ...resizeBox(fitBox(active.box, size), active.handle, movement, size),
            label: active.box.label,
            uuid: active.box.uuid,
          },
        ]
      case 'vertex':
        return [
          {
            points: movePolygonVertex(active.polygon.points, active.index, movement, size),
            uuid: active.polygon.uuid,
            label: active.polygon.label,
          },
        ]
      case 'pick':
        return moveRegions(active.moving, movement, size).map((region, index) => ({
          ...region,
          uuid: active.moving[index].uuid,
          label: active.moving[index].label,
        }))
      case 'polygon-point':
      case 'pan':
        return []
    }
  }

  function clear() {
    gesture.current = null
    setDrafts([])
    setCursor('')
  }

  useEffect(() => {
    const active = gesture.current
    if (!temporaryPan && active?.type === 'pan' && active.temporary) clear()
  }, [temporaryPan])

  function onCanvasKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const active = keyboardMove.current
    if (event.key === 'Escape' && (gesture.current || active)) {
      event.preventDefault()
      keyboardMove.current = null
      clear()
      return
    }
    if (tool === 'draw' && polygonDraft.length) {
      if (
        event.key === 'Enter' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey
      ) {
        event.preventDefault()
        void finishPolygon()
        return
      }
      if (event.key === 'Escape' || event.key === 'Backspace') {
        event.preventDefault()
        setPolygonDraft(event.key === 'Escape' ? [] : polygonDraft.slice(0, -2))
        return
      }
      if (event.key === 'Delete') {
        event.preventDefault()
        return
      }
    }
    if (
      !active &&
      editablePolygon &&
      selectedVertex?.uuid === editablePolygon.uuid &&
      ['Backspace', 'Delete'].includes(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      editablePolygon.points[selectedVertex.index] === selectedVertex.point.x &&
      editablePolygon.points[selectedVertex.index + 1] === selectedVertex.point.y
    ) {
      event.preventDefault()
      if (!event.repeat) removeVertex(editablePolygon, selectedVertex.index)
      return
    }
    const direction = arrowOffsets.get(event.key)
    if (!direction) {
      if (active && event.key !== 'Tab') event.stopPropagation()
      return
    }
    if ((!selected.size && !active) || event.ctrlKey || event.metaKey || event.altKey) return
    // Consume arrows before the workspace's document navigation sees them.
    event.preventDefault()
    if (!image || disabled || (!active && event.repeat) || gesture.current || panning) return
    const moving =
      active?.regions ?? boxes.filter((box) => selected.has(box.uuid) && !locked.has(box.uuid))

    if (!moving.length) return
    const step = event.shiftKey ? 10 : 1
    const moved = moveRegions(moving, { x: direction.x * step, y: direction.y * step }, image)
    const next = moved.map((box, index) => ({
      ...box,
      uuid: moving[index].uuid,
      label: moving[index].label,
    }))
    const keys = active?.keys ?? new Set<string>()
    keys.add(event.key)
    keyboardMove.current = { keys, regions: next }
    setDrafts(next)
  }

  function commitKeyboardMove() {
    const active = keyboardMove.current
    if (!active) return
    keyboardMove.current = null
    saveDrafts(active.regions)
  }

  function saveDrafts(next: Draft[]) {
    const updates = next.flatMap(({ label: _label, uuid, ...geometry }) =>
      uuid ? [{ ...geometry, uuid }] : [],
    )
    if (!updates.length) return
    // Keep the preview in place until the saved coordinates reach the canvas.
    setDrafts(next)
    void onUpdate(updates).finally(() => setDrafts((current) => (current === next ? [] : current)))
  }

  function onCanvasKeyUp(event: KeyboardEvent<HTMLDivElement>) {
    const active = keyboardMove.current
    if (active?.keys.delete(event.key) && active.keys.size === 0) commitKeyboardMove()
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!image || !ready) return
    const point = position(event)
    const active = gesture.current
    if (segmentation && tool === 'draw' && polygonDraft.length && !panning) {
      setDraftPointer(inImage(delta(origin, point, current.scale), image))
    }
    if (!active) {
      const handle = handleAt(point)
      const vertex = editablePolygon ? vertexAt(point, editablePolygon.points) : undefined
      const edge =
        editablePolygon && vertex === undefined
          ? polygonEdgeAt(
              editablePolygon.points,
              delta(origin, point, current.scale),
              6 / current.scale,
            )
          : undefined
      setCursor(
        panning
          ? 'grab'
          : disabled
            ? ''
            : handle
              ? `${handle.handle}-resize`
              : vertex !== undefined
                ? 'move'
                : edge !== undefined
                  ? 'copy'
                  : tool === 'draw' && label !== undefined
                    ? 'crosshair'
                    : hitsAt(point).length
                      ? 'pointer'
                      : '',
      )
      return
    }
    if (active.pointer !== event.pointerId) return
    const movement = delta(active.origin, point)
    if (active.type === 'pan') {
      if (active.temporary && !temporaryPan) return
      pan(active.view, movement)
    } else if (!disabled) {
      setDrafts(
        Math.hypot(movement.x, movement.y) >= dragThreshold ? draftFor(active, point, image) : [],
      )
    }
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current
    if (!image || active?.pointer !== event.pointerId) return
    clear()
    if (disabled || active.type === 'pan') return
    const point = position(event)
    const movement = delta(active.origin, point)
    if (Math.hypot(movement.x, movement.y) < dragThreshold) {
      if (active.type === 'resize' || active.type === 'vertex') return
      if (active.type === 'polygon-point') {
        addPolygonPoint(active.point)
        return
      }
      if (
        active.type === 'pick' &&
        active.edge !== undefined &&
        active.target &&
        'points' in active.target
      ) {
        const inserted = insertPolygonVertex(
          active.target.points,
          active.edge,
          delta(origin, point, current.scale),
        )
        if (inserted) {
          selectVertex({ ...active.target, points: inserted.points }, inserted.index)
          void onUpdate([{ uuid: active.target.uuid, points: inserted.points }])
        }
        return
      }
      const { hits } = active
      const additive = active.type === 'pick' && active.additive
      const index =
        additive || selected.size !== 1 ? -1 : hits.findIndex((box) => selected.has(box.uuid))
      const next = hits[index + 1] ?? hits[0]
      onPick(next?.uuid, additive)
      return
    }
    const edits = draftFor(active, point, image)
    if (active.type === 'draw') {
      const [box] = edits
      if ('x' in box && box.width >= 1 && box.height >= 1) void onAdd(box)
      return
    }
    if (active.type === 'vertex') {
      const [draft] = edits
      if ('points' in draft && isValidPolygon(draft.points)) {
        selectVertex({ ...active.polygon, points: draft.points }, active.index)
      }
    }
    if (
      active.type === 'pick' &&
      active.moving.length &&
      active.target &&
      !selected.has(active.target.uuid)
    ) {
      onPick(active.target.uuid)
    }
    saveDrafts(edits)
  }

  const drawingPolygon = segmentation && tool === 'draw'

  return (
    <figure className="min-w-0 bg-muted">
      <div
        ref={viewport}
        tabIndex={0}
        role="group"
        aria-label={
          segmentation
            ? t('react.segmentation-canvas', 'Segmentation canvas')
            : t('react.bounding-box-canvas', 'Bounding box canvas')
        }
        className="relative min-h-64 touch-none overflow-hidden bg-muted-foreground/10 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        style={{
          height: `calc(100dvh - ${verticalInset}px)`,
          cursor: cursor === 'grabbing' ? cursor : panning ? 'grab' : cursor || undefined,
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerLeave={() => setDraftPointer(undefined)}
        onDoubleClick={(event) => {
          if (!editablePolygon || panning) return
          const rect = event.currentTarget.getBoundingClientRect()
          const vertex = vertexAt(
            { x: event.clientX - rect.left, y: event.clientY - rect.top },
            editablePolygon.points,
          )
          if (vertex !== undefined) removeVertex(editablePolygon, vertex)
        }}
        onPointerUp={finish}
        onPointerCancel={(event) => {
          if (gesture.current?.pointer === event.pointerId) clear()
        }}
        onLostPointerCapture={(event) => {
          if (gesture.current?.pointer === event.pointerId) clear()
        }}
        onKeyDown={onCanvasKeyDown}
        onKeyUp={onCanvasKeyUp}
        onBlur={commitKeyboardMove}
      >
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="pointer-events-none absolute max-w-none"
            style={{
              left: origin.x,
              top: origin.y,
              width: image ? image.width * current.scale : undefined,
              height: image ? image.height * current.scale : undefined,
              visibility: ready ? 'visible' : 'hidden',
              filter: imageToneFilter(appearance),
            }}
            onLoad={(event) => {
              const size = {
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              }
              if (!size.width || !size.height) {
                setFailed(true)
                return
              }
              setImage(size)
              onImageSize(size)
            }}
            onError={() => setFailed(true)}
          />
        ) : (
          <p className="grid h-full place-items-center p-4 text-sm text-muted-foreground">
            {t('react.image-preview-unavailable', 'Image preview unavailable.')}
          </p>
        )}
        {ready && (
          <ImageRegionOverlay
            boxes={boxes}
            drafts={drafts}
            selected={selected}
            locked={locked}
            origin={origin}
            scale={current.scale}
            appearance={appearance}
            labelStyle={labelStyle}
            handles={{
              positions: handles,
              radius: resizeHandleRadius,
              color: selectedBox ? labelStyle(selectedBox.label).color : undefined,
            }}
            vertices={
              editablePolygon && {
                points:
                  selectedPreview && 'points' in selectedPreview
                    ? selectedPreview.points
                    : editablePolygon.points,
                color: labelStyle(editablePolygon.label).color,
                selectedIndex:
                  editablePolygon.uuid === selectedVertex?.uuid ? selectedVertex.index : undefined,
              }
            }
            polygonDraft={
              drawingPolygon && polygonDraft.length
                ? {
                    points: polygonDraft,
                    pointer: draftPointer,
                    color: label === undefined ? '#3b82f6' : labelStyle(label).color,
                  }
                : undefined
            }
          />
        )}
      </div>
      <ImageRegionCanvasStatus
        ref={statusBar}
        tool={tool}
        segmentation={segmentation}
        hasLabel={label !== undefined}
        disabled={disabled}
        ready={ready}
        polygon={
          drawingPolygon
            ? {
                points: polygonDraft,
                onFinish: () => void finishPolygon(),
                onUndoPoint: () => setPolygonDraft((current) => current.slice(0, -2)),
                onCancel: () => setPolygonDraft([]),
              }
            : undefined
        }
        zoom={zoom}
      />
    </figure>
  )
}
