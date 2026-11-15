import { useRef, useState } from 'react'

import { DemoFrame } from '../../components/demo-frame'
import { useEscapeAction } from '../../components/use-escape-action'
import {
  primaryButtonClassNames,
  softBoxClassNames,
  type DemoAccent,
} from '../../theme/accent'
import {
  cancelButtonClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { ProductCards } from './product-cards'
import { suggestedQuestions } from './product-comparison'
import { usePrompt } from './use-prompt'

export function PromptDemo({ accent }: { accent: DemoAccent }) {
  const [question, setQuestion] = useState('')
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const model = usePrompt()
  const busy = model.request === 'running'
  const canAsk =
    model.capability !== 'checking' && model.capability !== 'unavailable'
  useEscapeAction(busy, model.cancel)

  return (
    <DemoFrame
      accent={accent}
      title="Prompt"
      description="Find the right fit. Ask about the details that matter to you."
      busy={busy}
    >
      <div className="mx-auto max-w-4xl">
        <header className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Sample comparison · Fictional products
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            Headphones for everyday listening
          </h3>
        </header>
        <ProductCards />
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy && canAsk) void model.prompt(question)
          }}
        >
          <label className="block">
            <span className="sr-only">Question about these headphones</span>
            <textarea
              ref={questionRef}
              className={`${textFieldClassNames} min-h-24 w-full`}
              value={question}
              maxLength={1000}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="What matters to you?"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {suggestedQuestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="rounded-full border border-slate-200 px-3 py-2 text-left text-xs text-slate-600 hover:border-slate-400 hover:text-slate-950"
                onClick={() => {
                  setQuestion(suggestion)
                  questionRef.current?.focus()
                }}
              >
                {suggestion}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-3">
            {busy ? (
              <button
                type="button"
                className={cancelButtonClassNames}
                onClick={model.cancel}
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
              disabled={busy || !canAsk || !question.trim()}
              title={
                !canAsk ? 'Answers are unavailable in this browser.' : undefined
              }
            >
              Ask
            </button>
          </div>
        </form>
        <span role="status" className="sr-only">
          {busy
            ? 'Comparing headphones…'
            : model.request === 'canceled'
              ? 'Question canceled.'
              : model.answer
                ? 'Answer ready.'
                : 'Comparison ready.'}
        </span>
        {model.error ? (
          <p role="alert" className="mt-4 text-sm text-brand-red">
            {model.error}
          </p>
        ) : null}
        {model.answer ? (
          <section
            aria-label="Comparison answer"
            className={`mt-6 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">
                  AI answer · Based on this comparison
                </p>
                <h4 className="mt-2 font-semibold text-slate-950">
                  {model.answer.question}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Dismiss answer"
                className="rounded px-2 py-1 text-slate-500 hover:bg-white hover:text-slate-900"
                onClick={() => {
                  model.clearAnswer()
                  questionRef.current?.focus()
                }}
              >
                ×
              </button>
            </header>
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {model.answer.text}
            </p>
          </section>
        ) : null}
      </div>
    </DemoFrame>
  )
}
