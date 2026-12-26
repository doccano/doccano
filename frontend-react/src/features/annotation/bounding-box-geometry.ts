import type { BoxGeometry } from './types'

export type Point = { x: number; y: number }
export type Size = { width: number; height: number }

export const resizeHandles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
export type ResizeHandle = (typeof resizeHandles)[number]

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export function inImage(point: Point, size: Size) {
  return {
    x: clamp(point.x, 0, size.width),
    y: clamp(point.y, 0, size.height),
  }
}

export function drawBox(start: Point, end: Point): BoxGeometry {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  }
}

export function fitBox(box: BoxGeometry, size: Size): BoxGeometry {
  const minWidth = Math.min(box.width > 0 ? box.width : 1, 1)
  const minHeight = Math.min(box.height > 0 ? box.height : 1, 1)
  const x = clamp(box.x, 0, size.width - minWidth)
  const y = clamp(box.y, 0, size.height - minHeight)
  return {
    x,
    y,
    width: clamp(box.width - (x - box.x), minWidth, size.width - x),
    height: clamp(box.height - (y - box.y), minHeight, size.height - y),
  }
}

export function moveBoxes(boxes: BoxGeometry[], delta: Point, size: Size): BoxGeometry[] {
  const bounds = boxes.reduce(
    (bounds, box) => ({
      left: Math.min(bounds.left, box.x),
      top: Math.min(bounds.top, box.y),
      right: Math.max(bounds.right, box.x + box.width),
      bottom: Math.max(bounds.bottom, box.y + box.height),
    }),
    { left: size.width, top: size.height, right: 0, bottom: 0 },
  )
  const x = clamp(delta.x, -bounds.left, size.width - bounds.right)
  const y = clamp(delta.y, -bounds.top, size.height - bounds.bottom)
  return boxes.map((box) => ({ ...box, x: box.x + x, y: box.y + y }))
}

export function resizeBox(
  box: BoxGeometry,
  handle: ResizeHandle,
  delta: Point,
  size: Size,
): BoxGeometry {
  const right = box.x + box.width
  const bottom = box.y + box.height
  const minWidth = Math.min(1, box.width)
  const minHeight = Math.min(1, box.height)
  const x = handle.includes('w') ? clamp(box.x + delta.x, 0, right - minWidth) : box.x
  const y = handle.includes('n') ? clamp(box.y + delta.y, 0, bottom - minHeight) : box.y
  const nextRight = handle.includes('e') ? clamp(right + delta.x, x + minWidth, size.width) : right
  const nextBottom = handle.includes('s')
    ? clamp(bottom + delta.y, y + minHeight, size.height)
    : bottom
  return {
    x,
    y,
    width: x === box.x && nextRight === right ? box.width : nextRight - x,
    height: y === box.y && nextBottom === bottom ? box.height : nextBottom - y,
  }
}

export function containsPoint(box: BoxGeometry, point: Point, tolerance = 0) {
  return (
    point.x >= box.x - tolerance &&
    point.x <= box.x + box.width + tolerance &&
    point.y >= box.y - tolerance &&
    point.y <= box.y + box.height + tolerance
  )
}
