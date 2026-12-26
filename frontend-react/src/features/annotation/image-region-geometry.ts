import { fitBox, moveBoxes, clamp, type Point, type Size } from './bounding-box-geometry'
import { isValidPolygon, movePolygons } from './segmentation-geometry'
import type { BoxGeometry, RegionGeometry } from './types'

export function moveRegions(regions: RegionGeometry[], delta: Point, size: Size): RegionGeometry[] {
  if (regions.every((region) => 'points' in region)) {
    const bounded = regions.map(({ points }) =>
      points.map((value, index) => clamp(value, 0, index % 2 === 0 ? size.width : size.height)),
    )
    return movePolygons(bounded, delta, size).map((points) => ({ points }))
  }
  return moveBoxes(
    regions.filter((region) => 'x' in region).map((box) => fitBox(box, size)),
    delta,
    size,
  )
}

export function isValidRegion(region: RegionGeometry, size: Size) {
  if ('points' in region) {
    return (
      isValidPolygon(region.points) &&
      region.points.every(
        (value, index) => value >= 0 && value <= (index % 2 ? size.height : size.width),
      )
    )
  }
  const { x, y, width, height } = region
  return (
    x >= 0 &&
    y >= 0 &&
    width > 0 &&
    height > 0 &&
    x + width <= size.width &&
    y + height <= size.height
  )
}

export function imageToViewport(point: Point, origin: Point, scale: number): Point {
  return { x: origin.x + point.x * scale, y: origin.y + point.y * scale }
}

export function boxToViewport(box: BoxGeometry, origin: Point, scale: number): BoxGeometry {
  return {
    ...imageToViewport(box, origin, scale),
    width: box.width * scale,
    height: box.height * scale,
  }
}
