import { useLayoutEffect, useRef, useState } from 'react'
import { DemoFrame } from '../../components/demo-frame'
import { ExperimentalBadge } from '../../components/experimental-badge'
import { useEscapeAction } from '../../components/use-escape-action'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  cancelButtonClassNames,
  fieldLabelClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { AnnotatedReview } from './annotated-review'
import { correctionGroups } from './correction-ranges'
import { useProofreader } from './use-proofreader'

export const sampleReview = `I visited Linden Café with a friend on Saturday afternoon. The staff was really friendly and we recieved our drinks quickly. I ordered a cappuccino and a slice of apple cake, which were both delicious. The table near the window were a little small, but the room felt cosy and relaxed. I would definately come back, especially if they add a few more vegetarian sandwich options.

One small thing: the menu didnt list all the allergens clearly. Overall, it was a lovely place to spend an hour, and I would recomend it to friends.`

export function ProofreaderDemo({ accent }: { accent: DemoAccent }) {
  const [input, setInput] = useState(sampleReview)
  const proofreader = useProofreader()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const reviewRef = useRef<HTMLDivElement>(null)
  const returnToEditor = useRef(false)
  const busy = proofreader.request === 'running'
  const completed =
    proofreader.completedProofread?.input === input
      ? proofreader.completedProofread
      : null
  const marked = completed
    ? correctionGroups(input, completed.result.corrections)
    : null
  const count =
    marked?.groups.reduce((sum, group) => sum + group.corrections.length, 0) ??
    0
  const canCheck =
    proofreader.capability !== 'checking' &&
    proofreader.capability !== 'unavailable'
  useEscapeAction(busy, proofreader.cancel)
  useLayoutEffect(() => {
    if (completed) reviewRef.current?.focus()
    else if (returnToEditor.current) {
      returnToEditor.current = false
      inputRef.current?.focus()
    }
  }, [completed])

  return (
    <DemoFrame
      accent={accent}
      title="Proofreader"
      description="Give your review a final check."
      busy={busy}
      headerDetails={<ExperimentalBadge />}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Neighborhood cafés · Sample review
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            How was your visit?
          </h3>
        </header>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (canCheck && !busy && input.trim())
              void proofreader.proofread(input)
          }}
        >
          {completed && marked ? (
            <>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h4 className="text-sm font-semibold text-slate-800">
                  Your review
                </h4>
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  onClick={() => {
                    returnToEditor.current = true
                    proofreader.clear()
                  }}
                >
                  Edit review
                </button>
              </div>
              <div
                ref={reviewRef}
                tabIndex={-1}
                aria-label="Checked review"
                className="min-h-64 rounded-xl border border-slate-300 bg-white p-4"
              >
                <AnnotatedReview input={input} groups={marked.groups} />
              </div>
            </>
          ) : (
            <label className={fieldLabelClassNames}>
              Your review
              <textarea
                ref={inputRef}
                className={`${textFieldClassNames} min-h-72 w-full leading-8`}
                maxLength={5000}
                value={input}
                onChange={(event) => {
                  proofreader.clear()
                  setInput(event.target.value)
                }}
              />
            </label>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span role="status" className="text-xs text-slate-500">
              {completed
                ? count
                  ? `${count} suggestion${count === 1 ? '' : 's'}`
                  : marked?.skipped
                    ? 'Some suggestions could not be displayed.'
                    : 'No suggestions found.'
                : busy
                  ? 'Checking writing…'
                  : proofreader.request === 'canceled'
                    ? 'Check canceled.'
                    : ''}
            </span>
            <div className="flex gap-3">
              {busy ? (
                <button
                  type="button"
                  className={cancelButtonClassNames}
                  onClick={proofreader.cancel}
                >
                  Cancel
                </button>
              ) : null}
              <button
                type="submit"
                className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
                disabled={busy || !canCheck || !input.trim()}
              >
                Check writing
              </button>
            </div>
          </div>
        </form>
        {marked?.skipped && count ? (
          <p className="mt-3 text-xs text-slate-500">
            Some suggestions could not be displayed.
          </p>
        ) : null}
        {proofreader.error ? (
          <p role="alert" className="mt-4 text-sm text-brand-red">
            {proofreader.error}
          </p>
        ) : null}
        {proofreader.capability === 'unavailable' ? (
          <p className="mt-4 text-sm text-slate-500">
            AI proofreading is unavailable in this browser. You can still edit
            your review.
          </p>
        ) : null}
      </div>
    </DemoFrame>
  )
}
