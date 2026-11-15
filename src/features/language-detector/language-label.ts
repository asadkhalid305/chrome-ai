import type { DetectionResult } from './language-detector-api'

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' })
const residualCodes = new Set(['und', 'root', 'zxx'])

function languageName(code: string): string | undefined {
  if (residualCodes.has(code)) return undefined
  try {
    const name = languageNames.of(code)
    return name !== code ? name : undefined
  } catch {
    return undefined
  }
}

function isValidCandidate(
  candidate: DetectionResult,
): candidate is Required<DetectionResult> {
  return (
    typeof candidate.detectedLanguage === 'string' &&
    typeof candidate.confidence === 'number' &&
    Number.isFinite(candidate.confidence) &&
    candidate.confidence >= 0 &&
    candidate.confidence <= 1
  )
}

export function describeLanguage(results: readonly DetectionResult[]) {
  const candidates = results
    .filter(isValidCandidate)
    .map((candidate) => ({
      code: candidate.detectedLanguage,
      name: languageName(candidate.detectedLanguage) ?? 'Not identified',
      confidence: candidate.confidence,
    }))
    .sort((first, second) => second.confidence - first.confidence)
    .slice(0, 3)
  const first = candidates[0]
  const name = first ? languageName(first.code) : undefined
  // A display policy for this example, not a Chrome accuracy guarantee.
  if (first && name && first.confidence >= 0.8) {
    return { label: name, language: first.code, candidates }
  }
  return {
    label: first && name ? 'Language uncertain' : 'Not identified',
    language: undefined,
    candidates,
  }
}
