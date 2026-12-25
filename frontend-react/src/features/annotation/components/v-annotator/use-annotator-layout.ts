import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { measure, stack, type Fragment } from './layout'
import { textOffsets } from './offsets'
import type { Entity, Relation } from './types'

export function useAnnotatorLayout({
  text,
  entities,
  relations,
  graphemeMode,
  rtl,
}: {
  text: string
  entities: Entity[]
  relations: Relation[]
  graphemeMode: boolean
  rtl: boolean
}) {
  const surface = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLParagraphElement>(null)
  const [layout, setLayout] = useState<{ fragments: Map<number, Fragment[]>; width: number }>({
    fragments: new Map(),
    width: 0,
  })
  const offsets = useMemo(() => textOffsets(text, graphemeMode), [text, graphemeMode])
  const regions = useMemo(
    () =>
      stack(
        entities.flatMap((entity) => {
          const start = offsets.toText(entity.start_offset)
          const end = offsets.toText(entity.end_offset)
          return start === undefined ||
            end === undefined ||
            start < 0 ||
            start >= end ||
            end > text.length
            ? []
            : [{ id: entity.id, start, end, entity }]
        }),
      ),
    [entities, offsets, text.length],
  )
  const links = useMemo(() => {
    const byId = new Map(regions.map((region) => [region.id, region]))
    return stack(
      relations.flatMap((relation) => {
        const from = byId.get(relation.from_id)
        const to = byId.get(relation.to_id)
        return from && to
          ? [
              {
                id: relation.id,
                start: Math.min(from.start, to.start),
                end: Math.max(from.end, to.end),
                relation,
              },
            ]
          : []
      }),
    )
  }, [relations, regions])
  const entityRows = regions.reduce((rows, { level }) => Math.max(rows, level + 1), 0)
  const relationRows = links.reduce((rows, { level }) => Math.max(rows, level + 1), 0)

  useLayoutEffect(() => {
    const parent = surface.current
    const node = source.current?.firstChild
    if (!parent || !(node instanceof Text)) return
    let active = true

    const update = () => {
      if (!active) return
      const box = parent.getBoundingClientRect()
      setLayout({ fragments: measure(node, box, regions), width: box.width })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(parent)
    void document.fonts.ready.then(update)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [regions, entityRows, relationRows, rtl, text])

  const top = 22 + relationRows * 18
  const bottom = 12 + entityRows * 19

  return {
    surface,
    source,
    offsets,
    textStyle: {
      lineHeight: `${top + bottom + 20}px`,
      paddingBlockStart: Math.max(0, (top - bottom) / 2),
      paddingBlockEnd: Math.max(0, (bottom - top) / 2),
    },
    overlay: { ...layout, regions, links },
  }
}
