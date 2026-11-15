import { DemoFrame } from '../../components/demo-frame'
import type { DemoAccent } from '../../theme/accent'
import { ProductComparison } from './product-comparison-example'
import { ImagePromptExample } from './image-prompt-example'
import { StreamingPromptExample } from './streaming-prompt-example'

export function PromptDemo({ accent }: { accent: DemoAccent }) {
  return (
    <DemoFrame
      accent={accent}
      title="Prompt"
      description="Compare the details, describe a photo, or watch an idea take shape."
    >
      <ProductComparison accent={accent} />
      <div className="mx-auto max-w-4xl">
        <ImagePromptExample accent={accent} />
        <StreamingPromptExample accent={accent} />
      </div>
    </DemoFrame>
  )
}
