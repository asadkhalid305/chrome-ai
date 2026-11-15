import { describe, expect, it } from 'vitest'
import { describeLanguage } from './language-label'

describe('feed language labels', () => {
  it('labels only a confident named candidate and retains ranked alternatives', () => {
    const result = describeLanguage([
      { detectedLanguage: 'fr', confidence: 0.01 },
      { detectedLanguage: 'es', confidence: 0.98 },
      { detectedLanguage: 'pt', confidence: 0.005 },
      { detectedLanguage: 'root', confidence: 0.005 },
    ])
    expect(result.label).toBe('Spanish')
    expect(result.language).toBe('es')
    expect(result.candidates.map((candidate) => candidate.code)).toEqual([
      'es',
      'fr',
      'pt',
    ])
  })
  it('does not present low confidence as a fact', () => {
    const result = describeLanguage([
      { detectedLanguage: 'de', confidence: 0.62 },
    ])
    expect(result.label).toBe('Language uncertain')
    expect(result.language).toBeUndefined()
    expect(result.candidates[0]?.name).toBe('German')
  })
  it.each(['root', 'und', 'zxx', 'not a language', 'zz'])(
    'does not label unknown or residual code %s as a language',
    (detectedLanguage) => {
      expect(
        describeLanguage([{ detectedLanguage, confidence: 1 }]).label,
      ).toBe('Not identified')
    },
  )
  it('handles missing, empty, and malformed results without a misleading label', () => {
    expect(describeLanguage([]).label).toBe('Not identified')
    expect(
      describeLanguage([
        { detectedLanguage: 'en', confidence: NaN },
        { detectedLanguage: 'de', confidence: -1 },
        { detectedLanguage: 'es', confidence: 2 },
        { detectedLanguage: 'fr' },
      ]).candidates,
    ).toEqual([])
  })
})
