import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { relationLines } from './layout'
import type { Entity, Label, Menu, Position } from './types'
import type { useAnnotatorLayout } from './use-annotator-layout'

function actionPoint(event: MouseEvent<SVGGElement> | KeyboardEvent<SVGGElement>) {
  const box = event.currentTarget.getBoundingClientRect()
  return 'clientX' in event && event.detail
    ? { x: event.clientX, y: event.clientY }
    : { x: box.left, y: box.bottom }
}

export function AnnotationOverlay({
  layout,
  text,
  entityTitle,
  entityLabels,
  relationLabels,
  relationMode,
  from,
  busy,
  rtl,
  onSpanActivate,
  onOpenMenu,
}: {
  layout: ReturnType<typeof useAnnotatorLayout>['overlay']
  text: string
  entityTitle: string
  entityLabels: Label[]
  relationLabels: Label[]
  relationMode: boolean
  from: number | undefined
  busy: boolean
  rtl: boolean
  onSpanActivate: (entity: Entity, point: Position) => void
  onOpenMenu: (menu: Menu) => void
}) {
  const { t } = useTranslation()
  const arrow = useId()
  const [hovered, setHovered] = useState<number>()
  const { fragments, width, regions, links } = layout
  const entityByLabel = new Map(entityLabels.map((label) => [label.id, label]))
  const relationByLabel = new Map(relationLabels.map((label) => [label.id, label]))

  return (
    <svg
      className="pointer-events-none absolute inset-0 size-full overflow-visible select-none"
      aria-label={t('react.span-and-relation-annotations', 'Span and relation annotations')}
    >
      <defs>
        <marker id={arrow} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
          <path d="M 0 0 L 7 3 L 0 6 z" fill="context-stroke" />
        </marker>
      </defs>
      {links.map(({ relation, level }) => {
        const a = fragments.get(relation.from_id)?.[0]
        const b = fragments.get(relation.to_id)?.[0]
        if (!a || !b) return null
        const label = relationByLabel.get(relation.type)
        const name = label?.text ?? 'Unknown relation'
        const color = label?.background_color ?? '#74b8dc'
        const { paths, label: spot } = relationLines(a, b, level, width, rtl)
        const open = (event: MouseEvent<SVGGElement> | KeyboardEvent<SVGGElement>) =>
          onOpenMenu({
            ...actionPoint(event),
            kind: 'relation',
            id: relation.id,
            current: relation.type,
          })
        return (
          <g
            key={relation.id}
            role="button"
            tabIndex={busy ? -1 : 0}
            aria-label={`Relation: ${name}`}
            onClick={open}
            onContextMenu={(event) => {
              event.preventDefault()
              open(event)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                open(event)
              }
            }}
          >
            {paths.map((path, index) => (
              <g key={path}>
                <path
                  d={path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="12"
                  className="pointer-events-auto cursor-pointer"
                />
                <path
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  markerEnd={index === paths.length - 1 ? `url(#${arrow})` : undefined}
                />
              </g>
            ))}
            <text
              x={spot.x}
              y={spot.y - 3}
              textAnchor="middle"
              className="pointer-events-auto cursor-pointer fill-foreground text-xs"
            >
              {name.length > 24 ? `${name.slice(0, 23)}…` : name}
            </text>
          </g>
        )
      })}
      {regions.map(({ entity, level, start, end }) => {
        const label = entityByLabel.get(entity.label)
        const name = label?.text ?? 'Unknown label'
        const color = label?.background_color ?? '#74b8dc'
        const active = from === entity.id || hovered === entity.id
        const open = (event: MouseEvent<SVGGElement> | KeyboardEvent<SVGGElement>) =>
          onSpanActivate(entity, actionPoint(event))
        const spanFragments = fragments.get(entity.id) ?? []
        if (!spanFragments.length) return null
        return (
          <g
            key={entity.id}
            role="button"
            tabIndex={busy ? -1 : 0}
            aria-label={`${entityTitle}: ${name}, ${text.slice(start, end)}`}
            aria-pressed={relationMode ? from === entity.id : undefined}
            onMouseEnter={() => setHovered(entity.id)}
            onMouseLeave={() => setHovered(undefined)}
            onClick={open}
            onContextMenu={(event) => {
              event.preventDefault()
              if (!busy)
                onOpenMenu({
                  ...actionPoint(event),
                  kind: 'span',
                  id: entity.id,
                  current: entity.label,
                })
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                open(event)
              }
            }}
          >
            {spanFragments.map(({ left, right, bottom }, index) => (
              <g key={index} className="pointer-events-auto cursor-pointer">
                <line
                  x1={left}
                  x2={right}
                  y1={bottom + 3 + level * 19}
                  y2={bottom + 3 + level * 19}
                  stroke={color}
                  strokeWidth={active ? 6 : 4}
                  strokeLinecap="round"
                />
                {index === 0 && (
                  <text
                    x={left}
                    y={bottom + 17 + level * 19}
                    className="fill-foreground text-xs"
                    style={{
                      // With fill-box, 100% is the rendered label width.
                      transformBox: 'fill-box',
                      translate: `clamp(${-left}px, calc(${width - left}px - 100%), 0px)`,
                    }}
                  >
                    {name.length > 18 ? `${name.slice(0, 17)}…` : name}
                  </text>
                )}
              </g>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
