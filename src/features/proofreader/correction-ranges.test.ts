import { describe, expect, it } from 'vitest'
import { correctionGroups } from './correction-ranges'

describe('proofreading ranges', () => {
  it('sorts without mutating, merges overlaps, and leaves adjacent ranges separate', () => {
    const corrections = [
      { startIndex: 5, endIndex: 9, correction: 'second' },
      { startIndex: 0, endIndex: 3, correction: 'first' },
      { startIndex: 2, endIndex: 5, correction: 'overlap' },
      { startIndex: 0, endIndex: 0, correction: 'insert' },
    ]
    const snapshot = JSON.stringify(corrections)
    const { groups, skipped } = correctionGroups('abcdefghij', corrections)
    expect(groups.map((g) => [g.start, g.end, g.corrections.length])).toEqual([
      [0, 5, 3],
      [5, 9, 1],
    ])
    expect(skipped).toBe(0)
    expect(JSON.stringify(corrections)).toBe(snapshot)
  })
  it('rejects invalid indices and split surrogate pairs, accepting punctuation and exact UTF-16 offsets', () => {
    const input = '🙂 café, café.'
    const { groups, skipped } = correctionGroups(input, [
      { startIndex: 1, endIndex: 2, correction: 'bad split' },
      { startIndex: -1, endIndex: 1, correction: 'negative' },
      { startIndex: 5, endIndex: 4, correction: 'backwards' },
      { startIndex: 0, endIndex: 99, correction: 'outside' },
      { startIndex: 0.5, endIndex: 1, correction: 'fraction' },
      { startIndex: 9, endIndex: 13, correction: 'coffee' },
    ])
    expect(skipped).toBe(5)
    expect(input.slice(groups[0]!.start, groups[0]!.end)).toBe('café')
  })
  it('preserves insertion and deletion ranges at paragraph boundaries', () => {
    const input = 'Hello.\nHello.'
    const corrections = [
      { startIndex: 0, endIndex: 0, correction: 'Hi ' },
      { startIndex: 5, endIndex: 6, correction: '' },
      { startIndex: input.length, endIndex: input.length, correction: '!' },
    ]
    const { groups } = correctionGroups(input, corrections)
    expect(groups.map((g) => input.slice(g.start, g.end))).toEqual([
      '',
      '.',
      '',
    ])
  })
})
