import { useRef, useState } from 'react'

import { DemoFrame } from '../../components/demo-frame'
import {
  primaryButtonClassNames,
  softBoxClassNames,
  type DemoAccent,
} from '../../theme/accent'
import {
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { discussionTitle } from './discussion'
import { DiscussionThread } from './discussion-thread'
import { useDiscussionSummary } from './use-discussion-summary'

export function SummarizerDemo({ accent }: { accent: DemoAccent }) {
  const discussion = useDiscussionSummary()
  const [draft, setDraft] = useState('')
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const catchUpRef = useRef<HTMLButtonElement>(null)
  const buttonClass = `${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`
  return (
    <DemoFrame
      accent={accent}
      title="Summarizer"
      description="Pick up the conversation without reading every reply."
      busy={discussion.busy}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Community projects · Sample discussion
            </p>
            <h3 className="mt-2 text-xl font-bold text-slate-950">
              {discussionTitle}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {discussion.replies.length} replies
            </p>
          </div>
          <button
            ref={catchUpRef}
            type="button"
            className={buttonClass}
            disabled={!discussion.canSummarize}
            title={
              !discussion.canSummarize
                ? 'Summarization is unavailable in this browser.'
                : undefined
            }
            onClick={() => {
              if (discussion.busy) discussion.cancel()
              else void discussion.catchUp()
            }}
          >
            {discussion.busy ? 'Cancel' : 'Catch me up'}
          </button>
        </header>
        <span role="status" className="sr-only">
          {discussion.busy
            ? 'Summarizing discussion…'
            : discussion.summary
              ? 'Summary ready.'
              : 'Discussion ready.'}
        </span>
        {discussion.error ? (
          <p role="alert" className="mb-4 text-sm text-brand-red">
            {discussion.error}
          </p>
        ) : null}
        {discussion.summary ? (
          <section
            aria-label="Discussion summary"
            className={`mb-6 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-semibold text-slate-950">At a glance</h4>
                <p className="mt-1 text-xs text-slate-500">
                  AI summary · {discussion.summary.replyCount} replies
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss summary"
                onClick={() => {
                  discussion.dismissSummary()
                  catchUpRef.current?.focus()
                }}
                className="rounded px-2 py-1 text-slate-500 hover:bg-white hover:text-slate-900"
              >
                ×
              </button>
            </header>
            {discussion.newReplyCount ? (
              <p
                className="mt-3 text-xs font-semibold text-slate-600"
                role="status"
              >
                {discussion.newReplyCount} new{' '}
                {discussion.newReplyCount === 1 ? 'reply' : 'replies'} since
                this summary
              </p>
            ) : null}
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {discussion.summary.text}
            </p>
          </section>
        ) : null}
        <DiscussionThread replies={discussion.replies} accent={accent} />
        <form
          className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return
            discussion.addReply(draft)
            setDraft('')
            composerRef.current?.focus()
          }}
        >
          <label>
            <span className="sr-only">Reply</span>
            <textarea
              ref={composerRef}
              className={`${textFieldClassNames} min-h-24 w-full resize-y bg-white`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add to the discussion…"
            />
          </label>
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className={buttonClass}
              disabled={!draft.trim()}
            >
              Reply
            </button>
          </div>
        </form>
      </div>
    </DemoFrame>
  )
}
