import { afterEach, describe, expect, it } from 'vitest'
import {
  preserveExcerptWhitespace,
  readArticleSelection,
  splitParagraph,
} from './article-selection'

function fixture(text = 'Äpfel, Brot und Brot!') {
  const root = document.createElement('div')
  const paragraph = document.createElement('p')
  paragraph.dataset.paragraph = '2'
  paragraph.textContent = text
  root.append(paragraph)
  document.body.append(root)
  return {
    root,
    node: paragraph.firstChild!,
    selection: document.getSelection()!,
  }
}

afterEach(() => {
  document.getSelection()?.removeAllRanges()
  document.body.replaceChildren()
})

describe('article selection offsets', () => {
  it.each([
    [0, 6],
    [15, 20],
    [0, 20],
  ])('preserves exact offsets and punctuation (%s–%s)', (start, end) => {
    const { root, node, selection } = fixture()
    selection.setBaseAndExtent(node, start, node, end)
    const snapshot = readArticleSelection(root, selection)
    expect(snapshot).toEqual({
      paragraphId: 2,
      start,
      end,
      text: node.textContent!.slice(start, end),
      backward: false,
    })
    if (snapshot && snapshot !== 'cross-paragraph') {
      const [before, after] = splitParagraph(node.textContent!, snapshot)
      expect(before + snapshot.text + after).toBe(node.textContent)
    }
  })
  it('identifies the second occurrence rather than searching by text', () => {
    const { root, node, selection } = fixture('Brot und Brot')
    selection.setBaseAndExtent(node, 13, node, 9)
    expect(readArticleSelection(root, selection)).toEqual({
      paragraphId: 2,
      start: 9,
      end: 13,
      text: 'Brot',
      backward: true,
    })
  })
  it('ignores whitespace, collapsed ranges, and selections crossing the reader boundary', () => {
    const { root, node, selection } = fixture('   Wörter')
    selection.setBaseAndExtent(node, 0, node, 3)
    expect(readArticleSelection(root, selection)).toBeNull()
    selection.collapse(node, 4)
    expect(readArticleSelection(root, selection)).toBeNull()
    const outside = document.createTextNode('outside')
    document.body.append(outside)
    selection.setBaseAndExtent(node, 0, outside, 3)
    expect(readArticleSelection(root, selection)).toBeNull()
  })
})

it('preserves source whitespace when the model trims the excerpt', () => {
  expect(preserveExcerptWhitespace(' Wörter ', 'Words')).toBe(' Words ')
  expect(preserveExcerptWhitespace('Wörter', '  Words  ')).toBe('Words')
})
