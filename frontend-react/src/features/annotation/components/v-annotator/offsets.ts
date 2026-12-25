import GraphemeSplitter from 'grapheme-splitter'

export type SpanOffsets = { start_offset: number; end_offset: number }

export function textOffsets(text: string, graphemeMode: boolean) {
  // Browser ranges and legacy non-grapheme annotations both use UTF-16 offsets.
  const starts = graphemeMode ? [0] : undefined
  if (starts) {
    for (const grapheme of new GraphemeSplitter().splitGraphemes(text)) {
      starts.push(starts[starts.length - 1] + grapheme.length)
    }
  }
  const indices = starts && new Map(starts.map((start, index) => [start, index]))
  return {
    toStored: (index: number) => (indices ? indices.get(index) : index),
    toText: (offset: number) => (starts ? starts[offset] : offset),
  }
}

export function readTextSelection(root: HTMLElement): [number, number] | undefined {
  const selection = window.getSelection()
  if (!selection?.rangeCount || selection.isCollapsed) return
  const range = selection.getRangeAt(0)
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return
  const before = document.createRange()
  before.selectNodeContents(root)
  before.setEnd(range.startContainer, range.startOffset)
  const start = before.toString().length
  return [start, start + range.toString().length]
}

export function overlaps(a: SpanOffsets, b: SpanOffsets) {
  return a.start_offset < b.end_offset && b.start_offset < a.end_offset
}
