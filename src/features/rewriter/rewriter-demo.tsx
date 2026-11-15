import { useRef, useState } from 'react'
import { DemoFrame } from '../../components/demo-frame'
import { DraftSuggestion } from '../../components/draft-suggestion'
import { ExperimentalBadge } from '../../components/experimental-badge'
import { useEscapeAction } from '../../components/use-escape-action'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  cancelButtonClassNames,
  fieldLabelClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import type { RewriteChange } from './rewriter-api'
import { useRewriter } from './use-rewriter'

// Original fictional project-group message with details that can be checked
// against each suggestion, without relying on the model's outside knowledge.
export const sampleMessage =
  "hey team, just a quick reminder because i know everyone's got a lot going on right now. could you send your notes by Monday 23 November? i need them before our review on Tuesday 24 November at 18:30 in Room 3. we've got 12 seats, so tell me if you're joining. i'm trying to pull the agenda together and don't want anyone's work to get missed. if you've already sent your notes, there's no need to send them again. thanks for taking a moment to check this before the weekend!"

export function RewriterDemo({ accent }: { accent: DemoAccent }) {
  const [message, setMessage] = useState(sampleMessage)
  const [change, setChange] = useState<RewriteChange>('more-formal')
  const [previousMessage, setPreviousMessage] = useState<string | null>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const rewriteRef = useRef<HTMLButtonElement>(null)
  const rewriter = useRewriter(change)
  const busy = rewriter.request === 'running'
  const canRewrite =
    rewriter.capability !== 'checking' && rewriter.capability !== 'unavailable'
  useEscapeAction(busy, rewriter.cancel)

  return (
    <DemoFrame
      accent={accent}
      title="Rewriter"
      description="Find the right words for the message you already have."
      busy={busy}
      headerDetails={<ExperimentalBadge />}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            To the project group · Sample message
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            A message that lands well
          </h3>
        </header>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy && canRewrite) void rewriter.rewrite(message)
          }}
        >
          <label className={fieldLabelClassNames}>
            Your message
            <textarea
              ref={messageRef}
              className={`${textFieldClassNames} min-h-48`}
              maxLength={5000}
              value={message}
              onChange={(event) => {
                rewriter.clearSuggestion()
                setPreviousMessage(null)
                setMessage(event.target.value)
              }}
            />
          </label>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <label className={fieldLabelClassNames}>
              Adjust
              <select
                className={`${textFieldClassNames} bg-white`}
                value={change}
                onChange={(event) => {
                  rewriter.clearSuggestion()
                  setChange(event.target.value as RewriteChange)
                }}
              >
                <option value="more-formal">More formal</option>
                <option value="more-casual">More casual</option>
                <option value="shorter">Shorter</option>
                <option value="longer">Longer</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-3">
              {previousMessage !== null ? (
                <button
                  type="button"
                  className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                  onClick={() => {
                    rewriter.clearSuggestion()
                    setMessage(previousMessage)
                    setPreviousMessage(null)
                    messageRef.current?.focus()
                  }}
                >
                  Undo
                </button>
              ) : null}
              {busy ? (
                <button
                  type="button"
                  className={cancelButtonClassNames}
                  onClick={rewriter.cancel}
                >
                  Cancel
                </button>
              ) : null}
              <button
                ref={rewriteRef}
                type="submit"
                className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
                disabled={!canRewrite || busy || !message.trim()}
              >
                Rewrite
              </button>
            </div>
          </div>
        </form>
        <span role="status" className="sr-only">
          {busy
            ? 'Rewriting message…'
            : rewriter.request === 'canceled'
              ? 'Rewriting canceled.'
              : rewriter.output
                ? 'Suggested message ready.'
                : 'Message ready.'}
        </span>
        {rewriter.error ? (
          <p role="alert" className="mt-4 text-sm text-brand-red">
            {rewriter.error}
          </p>
        ) : null}
        {rewriter.capability === 'unavailable' ? (
          <p className="mt-4 text-sm text-slate-500">
            AI rewriting is unavailable for this setting in this browser. You
            can still edit your message.
          </p>
        ) : null}
        {rewriter.output ? (
          <DraftSuggestion
            accent={accent}
            label="Suggested message"
            text={rewriter.output}
            applyLabel="Apply"
            onApply={() => {
              setPreviousMessage(message)
              setMessage(rewriter.output)
              rewriter.clearSuggestion()
              messageRef.current?.focus()
            }}
            onDiscard={() => {
              rewriter.clearSuggestion()
              rewriteRef.current?.focus()
            }}
          />
        ) : null}
      </div>
    </DemoFrame>
  )
}
