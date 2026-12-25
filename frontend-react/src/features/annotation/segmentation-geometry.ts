import { clamp, type Point, type Size } from './bounding-box-geometry'

export function isValidPolygon(points: readonly number[]) {
  if (
    !Array.isArray(points) ||
    points.length < 6 ||
    points.length % 2 ||
    !points.every(Number.isFinite)
  )
    return false
  let doubleArea = 0
  for (let index = 0; index < points.length; index += 2) {
    const next = (index + 2) % points.length
    doubleArea += points[index] * points[next + 1] - points[next] * points[index + 1]
  }
  return Math.abs(doubleArea) > 0.001
}

export function removePolygonVertex(points: readonly number[], index: number) {
  const remaining = [...points]
  remaining.splice(index, 2)
  return isValidPolygon(remaining) ? remaining : undefined
}

export function insertPolygonVertex(points: readonly number[], edgeStart: number, point: Point) {
  const edgeEnd = (edgeStart + 2) % points.length
  const ax = points[edgeStart]
  const ay = points[edgeStart + 1]
  const dx = points[edgeEnd] - ax
  const dy = points[edgeEnd + 1] - ay
  const lengthSquared = dx ** 2 + dy ** 2
  if (!lengthSquared) return

  const fraction = ((point.x - ax) * dx + (point.y - ay) * dy) / lengthSquared
  if (fraction <= 0.01 || fraction >= 0.99) return

  const index = edgeStart + 2
  const updated = [...points]
  updated.splice(index, 0, ax + fraction * dx, ay + fraction * dy)
  return { points: updated, index }
}

export function movePolygonVertex(
  points: readonly number[],
  index: number,
  delta: Point,
  size: Size,
) {
  const updated = [...points]
  updated.splice(
    index,
    2,
    clamp(points[index] + delta.x, 0, size.width),
    clamp(points[index + 1] + delta.y, 0, size.height),
  )
  return updated
}

export function movePolygons(polygons: number[][], delta: Point, size: Size) {
  let minX = size.width
  let maxX = 0
  let minY = size.height
  let maxY = 0
  for (const points of polygons) {
    for (let index = 0; index < points.length; index += 2) {
      minX = Math.min(minX, points[index])
      maxX = Math.max(maxX, points[index])
      minY = Math.min(minY, points[index + 1])
      maxY = Math.max(maxY, points[index + 1])
    }
  }
  const x = clamp(delta.x, -minX, size.width - maxX)
  const y = clamp(delta.y, -minY, size.height - maxY)
  return polygons.map((points) => points.map((value, index) => value + (index % 2 === 0 ? x : y)))
}

export function polygonEdgeAt(points: number[], point: Point, tolerance: number) {
  let closest = tolerance ** 2
  let hit: number | undefined
  for (let index = 0; index < points.length; index += 2) {
    const next = (index + 2) % points.length
    const x = points[index]
    const y = points[index + 1]
    const dx = points[next] - x
    const dy = points[next + 1] - y
    const length = dx ** 2 + dy ** 2
    if (!length) continue
    const fraction = clamp(((point.x - x) * dx + (point.y - y) * dy) / length, 0, 1)
    const distance = (point.x - x - fraction * dx) ** 2 + (point.y - y - fraction * dy) ** 2
    if (distance < closest) {
      closest = distance
      hit = index
    }
  }
  return hit
}

export function polygonContainsPoint(points: number[], point: Point) {
  let inside = false
  for (let index = 0; index < points.length; index += 2) {
    const next = (index + 2) % points.length
    const y = points[index + 1]
    const nextY = points[next + 1]
    if (y > point.y === nextY > point.y) continue
    const crossing = points[index] + ((point.y - y) * (points[next] - points[index])) / (nextY - y)
    if (point.x < crossing) inside = !inside
  }
  return inside
}
