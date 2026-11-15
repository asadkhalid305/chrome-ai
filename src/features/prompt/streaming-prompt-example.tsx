import { useRef, useState } from 'react'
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
import { useStreamingPrompt } from './use-streaming-prompt'

export function StreamingPromptExample({ accent }: { accent: DemoAccent }) {
  const [topic, setTopic] = useState('Learn CSS Grid in 30 minutes')
  const topicRef = useRef<HTMLTextAreaElement>(null)
  const model = useStreamingPrompt()
  const busy = model.request === 'running'
  useEscapeAction(busy, model.cancel)
  return (
    <section
      aria-labelledby="streaming-prompt-heading"
      aria-busy={busy}
      className={`mt-12 border-t border-slate-200 pt-10 ${busy ? 'cursor-progress' : ''}`}
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        Streaming output
      </p>
      <h3
        id="streaming-prompt-heading"
        className="mt-2 text-xl font-bold text-slate-950"
      >
        A plan for your next study session
      </h3>
      <p className="mt-2 text-sm text-slate-600">
        Choose a topic and time budget. Watch the plan take shape.
      </p>
      <form
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (!busy) void model.generate(topic)
        }}
      >
        <label className="block">
          <span className="sr-only">Study topic and time budget</span>
          <textarea
            ref={topicRef}
            className={`${textFieldClassNames} min-h-24 w-full`}
            maxLength={1000}
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
        </label>
        <div className="mt-3 flex justify-end gap-3">
          {busy ? (
            <button
              type="button"
              className={cancelButtonClassNames}
              onClick={model.cancel}
            >
              Stop
            </button>
          ) : null}
          <button
            type="submit"
            className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
            disabled={
              busy ||
              !topic.trim() ||
              model.capability === 'checking' ||
              model.capability === 'unavailable'
            }
          >
            Build plan
          </button>
        </div>
      </form>
      <span role="status" className="sr-only">
        {busy
          ? 'Drafting study plan…'
          : model.request === 'canceled'
            ? 'Plan stopped.'
            : model.plan?.complete
              ? 'Study plan ready.'
              : 'Study planner ready.'}
      </span>
      {model.error ? (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {model.error}
        </p>
      ) : null}
      {model.capability === 'unavailable' ? (
        <p className="mt-4 text-sm text-slate-500">
          Streaming prompts are unavailable in this browser.
        </p>
      ) : null}
      {model.plan ? (
        <section
          aria-label="Study plan"
          className={`mt-5 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
        >
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {model.plan.complete
                  ? 'AI study plan'
                  : busy
                    ? 'AI draft · Streaming'
                    : 'AI draft · Incomplete'}
              </p>
              <h4 className="mt-2 font-semibold text-slate-950">
                {model.plan.topic}
              </h4>
            </div>
            <button
              type="button"
              aria-label="Dismiss study plan"
              className="rounded px-2 py-1 text-slate-500 hover:bg-white hover:text-slate-900"
              onClick={() => {
                model.clear()
                topicRef.current?.focus()
              }}
            >
              ×
            </button>
          </header>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
            {model.plan.text.trimEnd()}
          </p>
        </section>
      ) : null}
    </section>
  )
}
