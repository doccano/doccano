import type { Point, ResizeHandle } from '../bounding-box-geometry'
import { boxToViewport, imageToViewport } from '../image-region-geometry'
import { isValidPolygon } from '../segmentation-geometry'
import type { ImageRegion, RegionAppearance, RegionFields } from '../types'

export function ImageRegionOverlay({
  boxes,
  drafts,
  selected,
  locked,
  origin,
  scale,
  appearance,
  labelStyle,
  handles,
  vertices,
  polygonDraft,
}: {
  boxes: ImageRegion[]
  drafts: (RegionFields & { uuid?: string })[]
  selected: Set<string>
  locked: Set<string>
  origin: Point
  scale: number
  appearance: Pick<RegionAppearance, 'names' | 'opacity' | 'stroke'>
  labelStyle: (label: number) => { color: string; name: string }
  handles: {
    positions: (Point & { handle: ResizeHandle })[]
    radius: number
    color?: string
  }
  vertices?: { points: number[]; color: string; selectedIndex?: number }
  polygonDraft?: { points: number[]; pointer?: Point; color: string }
}) {
  const previews = new Set(drafts.map(({ uuid }) => uuid))

  function displayPoint(x: number, y: number) {
    return imageToViewport({ x, y }, origin, scale)
  }

  function displayPoints(points: number[]) {
    return points
      .map((value, index) => (index % 2 === 0 ? origin.x : origin.y) + value * scale)
      .join(' ')
  }

  const renderRegion = (region: RegionFields & { uuid?: string }, key: string, active: boolean) => {
    const polygon = 'points' in region ? region.points : undefined
    if (polygon && !isValidPolygon(polygon)) return null
    const position =
      'x' in region
        ? boxToViewport(region, origin, scale)
        : displayPoint(region.points[0], region.points[1])
    const { color, name } = labelStyle(region.label)
    const strokeWidth = appearance.stroke + (active ? 1 : 0)
    const outline = {
      fill: color,
      fillOpacity: appearance.opacity / 100,
      stroke: color,
      strokeWidth,
      strokeDasharray: region.uuid && locked.has(region.uuid) ? '6 4' : undefined,
    }
    const highlight = { fill: 'none', stroke: 'white', strokeWidth: strokeWidth + 2 }
    return (
      <g key={key}>
        {polygon ? (
          <>
            {active && <polygon points={displayPoints(polygon)} {...highlight} />}
            <polygon data-polygon-id={region.uuid} points={displayPoints(polygon)} {...outline} />
          </>
        ) : (
          <>
            {active && <rect {...position} {...highlight} />}
            <rect {...position} {...outline} />
          </>
        )}
        {appearance.names && (
          <text
            x={position.x + 4}
            y={position.y + 15}
            fill="white"
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinejoin="round"
            paintOrder="stroke"
            className="text-xs font-semibold"
          >
            {name}
          </text>
        )}
      </g>
    )
  }

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
      {boxes
        .filter((box) => !selected.has(box.uuid) && !previews.has(box.uuid))
        .map((box) => renderRegion(box, box.uuid, false))}
      {boxes
        .filter((box) => selected.has(box.uuid) && !previews.has(box.uuid))
        .map((box) => renderRegion(box, box.uuid, true))}
      {drafts.map((box) => renderRegion(box, box.uuid ?? 'draft', true))}
      {handles.positions.map(({ handle, x, y }) => (
        <rect
          key={handle}
          data-resize-handle={handle}
          x={x - handles.radius}
          y={y - handles.radius}
          width={handles.radius * 2}
          height={handles.radius * 2}
          rx={2}
          fill="white"
          stroke={handles.color}
          strokeWidth={2}
        />
      ))}
      {vertices?.points.map((value, index) => {
        if (index % 2) return null
        const point = displayPoint(value, vertices.points[index + 1])
        const active = vertices.selectedIndex === index
        return (
          <circle
            key={index}
            data-vertex={index}
            cx={point.x}
            cy={point.y}
            r="5"
            fill={active ? vertices.color : 'white'}
            stroke={vertices.color}
            strokeWidth="2"
          />
        )
      })}
      {polygonDraft && (
        <g>
          <polyline
            points={displayPoints(
              polygonDraft.pointer
                ? [...polygonDraft.points, polygonDraft.pointer.x, polygonDraft.pointer.y]
                : polygonDraft.points,
            )}
            stroke={polygonDraft.color}
            strokeWidth={appearance.stroke}
            fill="none"
          />
          {polygonDraft.points.map((value, index) => {
            if (index % 2) return null
            const point = displayPoint(value, polygonDraft.points[index + 1])
            return (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={index === 0 ? 6 : 4}
                fill={polygonDraft.color}
                stroke="white"
                strokeWidth="2"
              />
            )
          })}
        </g>
      )}
    </svg>
  )
}
