export interface CorrectionGroup {
  start: number
  end: number
  corrections: ProofreadCorrection[]
}

function splitsSurrogate(input: string, index: number) {
  const before = input.charCodeAt(index - 1)
  const after = input.charCodeAt(index)
  return (
    before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff
  )
}

// Offsets address the original UTF-16 string. Group overlapping ranges rather
// than rendering duplicated text, and reject ranges that cannot safely map to it.
export function correctionGroups(
  input: string,
  corrections: readonly ProofreadCorrection[],
) {
  const valid = corrections
    .filter(
      (c) =>
        Number.isInteger(c.startIndex) &&
        Number.isInteger(c.endIndex) &&
        c.startIndex >= 0 &&
        c.endIndex >= c.startIndex &&
        c.endIndex <= input.length &&
        typeof c.correction === 'string' &&
        !splitsSurrogate(input, c.startIndex) &&
        !splitsSurrogate(input, c.endIndex),
    )
    .sort((a, b) => a.startIndex - b.startIndex || a.endIndex - b.endIndex)
  const groups: CorrectionGroup[] = []
  for (const correction of valid) {
    const last = groups.at(-1)
    if (
      last &&
      (correction.startIndex < last.end || correction.startIndex === last.start)
    ) {
      last.end = Math.max(last.end, correction.endIndex)
      last.corrections.push(correction)
    } else
      groups.push({
        start: correction.startIndex,
        end: correction.endIndex,
        corrections: [correction],
      })
  }
  return { groups, skipped: corrections.length - valid.length }
}
