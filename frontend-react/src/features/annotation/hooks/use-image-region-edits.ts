import { useMutation, useQueryClient } from '@tanstack/react-query'
import { t } from 'i18next'
import { useRef, useState } from 'react'
import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { changeImageRegion, saveImageRegion } from '../api/annotation-api'
import type { BoxGeometry, ImageRegion, PolygonGeometry, RegionEdit, RegionKind } from '../types'

type History = { undo: RegionEdit[][]; redo: RegionEdit[][] }
type Operation = { type: 'edit'; edits: RegionEdit[] } | { type: 'undo' | 'redo' }

function readLocks(key: string): Set<string> {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(values)) return new Set(values.filter((value) => typeof value === 'string'))
  } catch {
    // In-memory locks remain available when browser storage is unavailable.
  }
  return new Set()
}

function touchesLockedRegion(edits: RegionEdit[], locked: Set<string>) {
  return edits.some((edit) =>
    edit.action === 'add'
      ? edit.region.uuid !== undefined && locked.has(edit.region.uuid)
      : locked.has(edit.uuid),
  )
}

export function useImageRegionEdits(
  projectId: number,
  exampleId: number | undefined,
  username: string,
  kind: RegionKind,
) {
  const client = useQueryClient()
  const histories = useRef(new Map<number, History>())
  const running = useRef(false)
  const storageKey = `doccano:${kind === 'bboxes' ? 'box' : 'polygon'}-locks:${projectId}:${username}`
  const [locked, setLocked] = useState(() => readLocks(storageKey))
  const history = exampleId === undefined ? undefined : histories.current.get(exampleId)

  const mutation = useMutation({
    mutationFn: async ({ id, operation }: { id: number; operation: Operation }) => {
      const queryKey = [kind, projectId, id]
      const history = histories.current.get(id) ?? { undo: [], redo: [] }
      histories.current.set(id, history)
      const { type } = operation
      const edits = type === 'edit' ? operation.edits : (history[type].at(-1) ?? [])
      if (!edits.length || touchesLockedRegion(edits, locked)) return []
      const inverse: RegionEdit[] = []
      const added: ImageRegion[] = []
      try {
        await client.cancelQueries({ queryKey })
        const boxes = new Map(
          client.getQueryData<ImageRegion[]>(queryKey)?.map((box) => [box.uuid, box]),
        )
        for (const edit of edits) {
          const before = edit.action === 'add' ? undefined : boxes.get(edit.uuid)
          if (edit.action !== 'add' && !before) {
            throw new Error(t('react.region-missing', 'An annotation is no longer available.'))
          }
          if (edit.action === 'add') {
            const box = await saveImageRegion(projectId, id, kind, edit)
            inverse.push({ action: 'remove', uuid: box.uuid })
            added.push(box)
            boxes.set(box.uuid, box)
          } else if (before && edit.action === 'update') {
            const region: Partial<BoxGeometry & PolygonGeometry & { label: number }> = {}
            if (edit.region.label !== undefined) region.label = before.label
            if ('points' in before && 'points' in edit.region) {
              region.points = before.points
            } else if ('x' in before) {
              for (const field of ['x', 'y', 'width', 'height'] as const) {
                if (field in edit.region) region[field] = before[field]
              }
            }
            const box = await saveImageRegion(projectId, id, kind, {
              action: 'update',
              id: before.id,
              region: edit.region,
            })
            inverse.push({ action: 'update', uuid: before.uuid, region })
            boxes.set(box.uuid, box)
          } else if (before) {
            await changeImageRegion(projectId, id, kind, { action: 'remove', id: before.id })
            const { label, uuid, prob } = before
            const geometry =
              'points' in before
                ? { points: before.points }
                : { x: before.x, y: before.y, width: before.width, height: before.height }
            inverse.push({ action: 'add', region: { ...geometry, label, uuid, prob } })
            boxes.delete(uuid)
          }
          client.setQueryData(queryKey, Array.from(boxes.values()))
        }
        return added
      } finally {
        if (inverse.length) {
          // Keep successful requests undoable if a later request in the batch fails.
          const reverse = inverse.reverse()
          if (type === 'edit') {
            history.undo.push(reverse)
            history.redo.length = 0
          } else {
            history[type].pop()
            const remaining = edits.slice(inverse.length)
            if (remaining.length) history[type].push(remaining)
            history[type === 'undo' ? 'redo' : 'undo'].push(reverse)
          }
        }
        await Promise.all([
          client.invalidateQueries({ queryKey }),
          client.invalidateQueries({ queryKey: datasetQueryKey(projectId) }),
          client.invalidateQueries({ queryKey: ['project-metrics', projectId] }),
        ])
      }
    },
  })

  async function run(operation: Operation) {
    if (exampleId === undefined || running.current) return []
    running.current = true
    try {
      return await mutation.mutateAsync({ id: exampleId, operation })
    } finally {
      running.current = false
    }
  }

  function toggleLocks(uuids: string[]) {
    if (running.current || uuids.length === 0) return
    const next = new Set(locked)
    const unlock = uuids.every((uuid) => locked.has(uuid))
    for (const uuid of uuids) {
      if (unlock) next.delete(uuid)
      else next.add(uuid)
    }
    setLocked(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]))
    } catch {
      // The current editor still honors the locks.
    }
  }

  function canRun(type: 'undo' | 'redo') {
    const edits = history?.[type].at(-1)
    return Boolean(edits?.length && !touchesLockedRegion(edits, locked))
  }

  return {
    mutation,
    locked,
    toggleLocks,
    edit: (edits: RegionEdit[]) => run({ type: 'edit', edits }),
    undo: () => run({ type: 'undo' }),
    redo: () => run({ type: 'redo' }),
    canUndo: canRun('undo'),
    canRedo: canRun('redo'),
  }
}
