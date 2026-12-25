export type TextRegion = { id: number; start: number; end: number }
export type Fragment = { left: number; right: number; top: number; bottom: number }

export function stack<T extends TextRegion>(items: T[]) {
  const ends: number[] = []
  return items
    .slice()
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .map((item) => {
      const available = ends.findIndex((end) => end <= item.start)
      const level = available === -1 ? ends.length : available
      ends[level] = item.end
      return { ...item, level }
    })
}

export function measure(node: Text, origin: DOMRect, regions: TextRegion[]) {
  const range = document.createRange()
  return new Map(
    regions.map(({ id, start, end }) => {
      range.setStart(node, start)
      range.setEnd(node, end)
      const fragments = Array.from(range.getClientRects())
        .filter((rect) => rect.width > 0)
        .map((rect) => ({
          left: rect.left - origin.left,
          right: rect.right - origin.left,
          top: rect.top - origin.top,
          bottom: rect.bottom - origin.top,
        }))
      return [id, fragments]
    }),
  )
}

export function relationLines(
  from: Fragment,
  to: Fragment,
  level: number,
  width: number,
  rtl: boolean,
) {
  const x1 = (from.left + from.right) / 2
  const x2 = (to.left + to.right) / 2
  const y1 = from.top - 3
  const y2 = to.top - 3
  const rise = 15 + level * 18
  if (Math.abs(y1 - y2) < 2) {
    return {
      paths: [`M ${x1} ${y1} V ${y1 - rise} H ${x2} V ${y2}`],
      label: { x: (x1 + x2) / 2, y: y1 - rise },
    }
  }

  const forward = y1 < y2 !== rtl
  const outgoing = forward ? width - 4 : 4
  const incoming = forward ? 4 : width - 4
  return {
    paths: [
      `M ${x1} ${y1} V ${y1 - rise} H ${outgoing}`,
      `M ${incoming} ${y2 - rise} H ${x2} V ${y2}`,
    ],
    label: { x: (x1 + outgoing) / 2, y: y1 - rise },
  }
}
