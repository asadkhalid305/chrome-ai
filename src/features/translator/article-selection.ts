export interface ArticleSelection {
  paragraphId: number
  start: number
  end: number
  text: string
  backward: boolean
}

export function readArticleSelection(
  root: HTMLElement,
  selection: Selection | null,
): ArticleSelection | 'cross-paragraph' | null {
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1)
    return null
  const range = selection.getRangeAt(0)
  if (
    !root.contains(range.startContainer) ||
    !root.contains(range.endContainer)
  )
    return null
  const paragraphFor = (node: Node) =>
    (node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement
    )?.closest<HTMLElement>('[data-paragraph]')
  const first = paragraphFor(range.startContainer)
  const last = paragraphFor(range.endContainer)
  if (!first || !last) return null
  if (first !== last) return 'cross-paragraph'
  const prefix = range.cloneRange()
  prefix.selectNodeContents(first)
  prefix.setEnd(range.startContainer, range.startOffset)
  const text = range.toString()
  if (!text.trim()) return null
  const start = prefix.toString().length
  return {
    paragraphId: Number(first.dataset.paragraph),
    start,
    end: start + text.length,
    text,
    backward:
      selection.anchorNode !== range.startContainer ||
      selection.anchorOffset !== range.startOffset,
  }
}

export function splitParagraph(original: string, selection: ArticleSelection) {
  return [
    original.slice(0, selection.start),
    original.slice(selection.end),
  ] as const
}

// Models often trim boundary spaces. Keep the excerpt's original boundaries so
// an inline preview cannot join two words that were separated in the source.
export function preserveExcerptWhitespace(source: string, translation: string) {
  const leading = source.match(/^\s*/)?.[0] ?? ''
  const trailing = source.match(/\s*$/)?.[0] ?? ''
  return leading + translation.trim() + trailing
}

// Use German sentence boundaries rather than splitting on every full stop.
// A selection spanning sentences includes every sentence it touches.
export function expandToSentences(
  selection: ArticleSelection,
  paragraph: string,
): ArticleSelection {
  const segments = [
    ...new Intl.Segmenter('de', { granularity: 'sentence' }).segment(paragraph),
  ]
  const selectedText = paragraph.slice(selection.start, selection.end)
  const contentStart =
    selection.start + (selectedText.match(/^\s*/)?.[0].length ?? 0)
  const contentEnd =
    selection.end - (selectedText.match(/\s*$/)?.[0].length ?? 0)
  const touched = segments.filter(
    ({ index, segment }) =>
      contentStart < index + segment.length && contentEnd > index,
  )
  if (!touched.length) return selection
  const first = touched[0]!
  const last = touched[touched.length - 1]!
  const start = first.index + (first.segment.match(/^\s*/)?.[0].length ?? 0)
  const end = last.index + last.segment.trimEnd().length
  return { ...selection, start, end, text: paragraph.slice(start, end) }
}
