export interface ComparisonProduct {
  name: string
  facts: { label: string; value: string }[]
}

// Fictional sample products, not current shopping recommendations. The cards
// and model context read the same facts so the two views cannot drift apart.
export const comparisonProducts: readonly ComparisonProduct[] = [
  {
    name: 'Harbor Mini',
    facts: [
      { label: 'Price', value: '€79' },
      { label: 'Battery', value: 'Up to 24 hours' },
      { label: 'Weight', value: '180 g' },
      { label: 'Noise cancellation', value: 'No' },
      { label: 'Connection', value: 'Bluetooth only' },
      { label: 'Foldable', value: 'Yes' },
    ],
  },
  {
    name: 'Harbor Plus',
    facts: [
      { label: 'Price', value: '€129' },
      { label: 'Battery', value: 'Up to 40 hours' },
      { label: 'Weight', value: '240 g' },
      { label: 'Noise cancellation', value: 'Yes' },
      { label: 'Connection', value: 'Bluetooth and 3.5 mm cable' },
      { label: 'Foldable', value: 'Yes' },
    ],
  },
  {
    name: 'Harbor Studio',
    facts: [
      { label: 'Price', value: '€179' },
      { label: 'Battery', value: 'Up to 30 hours' },
      { label: 'Weight', value: '290 g' },
      { label: 'Noise cancellation', value: 'Yes' },
      { label: 'Connection', value: 'Bluetooth and USB-C audio' },
      { label: 'Foldable', value: 'No' },
    ],
  },
]

export const comparisonContext = comparisonProducts
  .map(
    (product) =>
      `${product.name}\n${product.facts.map((fact) => `${fact.label}: ${fact.value}`).join('\n')}`,
  )
  .join('\n\n')

export const suggestedQuestions = [
  'Which is lightest for my commute?',
  'Which has noise cancellation under €150?',
  'Are any waterproof?',
]
