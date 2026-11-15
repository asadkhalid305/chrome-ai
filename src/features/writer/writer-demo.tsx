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
  fieldLabelClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import {
  announcementTask,
  eventContext,
  sampleEvent,
  type EventDetails,
} from './event-announcement'
import { useWriter } from './use-writer'

export function WriterDemo({ accent }: { accent: DemoAccent }) {
  const [event, setEvent] = useState<EventDetails>(() => ({ ...sampleEvent }))
  const [draft, setDraft] = useState('')
  const draftRef = useRef<HTMLTextAreaElement>(null)
  const generateRef = useRef<HTMLButtonElement>(null)
  const writer = useWriter()
  const busy = writer.request === 'running'
  const canGenerate =
    writer.capability !== 'checking' && writer.capability !== 'unavailable'
  const hasDetails = Boolean(
    event.name.trim() && event.when.trim() && event.where.trim(),
  )
  const buttonClass = `${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`
  useEscapeAction(busy, writer.cancel)

  function changeDetail(field: keyof EventDetails, value: string) {
    // A suggestion belongs to the exact facts used for its request. The user's
    // editable announcement remains theirs, even if those facts change later.
    writer.clearSuggestion()
    setEvent((current) => ({ ...current, [field]: value }))
  }

  return (
    <DemoFrame
      accent={accent}
      title="Writer"
      description="Turn event details into an announcement you can make your own."
      busy={busy}
      headerDetails={
        <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Experimental
        </span>
      }
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Community noticeboard · Sample event
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            An invitation worth sharing
          </h3>
        </header>
        <form
          className="grid gap-4"
          onSubmit={(formEvent) => {
            formEvent.preventDefault()
            if (hasDetails && canGenerate && !busy)
              void writer.write(announcementTask, eventContext(event))
          }}
        >
          <label className={fieldLabelClassNames}>
            Event name
            <input
              className={textFieldClassNames}
              value={event.name}
              required
              maxLength={150}
              onChange={(e) => changeDetail('name', e.target.value)}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={fieldLabelClassNames}>
              When
              <input
                className={textFieldClassNames}
                value={event.when}
                required
                maxLength={200}
                onChange={(e) => changeDetail('when', e.target.value)}
              />
            </label>
            <label className={fieldLabelClassNames}>
              Where
              <input
                className={textFieldClassNames}
                value={event.where}
                required
                maxLength={200}
                onChange={(e) => changeDetail('where', e.target.value)}
              />
            </label>
          </div>
          <label className={fieldLabelClassNames}>
            Details
            <textarea
              className={`${textFieldClassNames} min-h-28`}
              value={event.details}
              maxLength={2000}
              onChange={(e) => changeDetail('details', e.target.value)}
            />
          </label>
          <div className="flex justify-end gap-3">
            {busy ? (
              <button
                type="button"
                className={cancelButtonClassNames}
                onClick={writer.cancel}
              >
                Cancel
              </button>
            ) : null}
            <button
              ref={generateRef}
              type="submit"
              className={buttonClass}
              disabled={!hasDetails || !canGenerate || busy}
            >
              Draft announcement
            </button>
          </div>
        </form>
        <span role="status" className="sr-only">
          {busy
            ? 'Drafting announcement…'
            : writer.request === 'canceled'
              ? 'Drafting canceled.'
              : writer.suggestion
                ? 'Suggested draft ready.'
                : draft
                  ? 'Announcement ready.'
                  : 'Editor ready.'}
        </span>
        {writer.error ? (
          <p role="alert" className="mt-4 text-sm text-brand-red">
            {writer.error}
          </p>
        ) : null}
        {writer.capability === 'unavailable' ? (
          <p className="mt-4 text-sm text-slate-500">
            AI drafting is unavailable in this browser. You can still write your
            announcement below.
          </p>
        ) : null}
        {writer.suggestion ? (
          <section
            aria-label="Suggested announcement"
            className={`mt-6 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
          >
            <h4 className="text-xs font-semibold text-slate-500">
              AI suggestion
            </h4>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {writer.suggestion}
            </p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-white"
                onClick={() => {
                  writer.clearSuggestion()
                  generateRef.current?.focus()
                }}
              >
                Discard
              </button>
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setDraft(writer.suggestion)
                  writer.clearSuggestion()
                  draftRef.current?.focus()
                }}
              >
                Use draft
              </button>
            </div>
          </section>
        ) : null}
        <section
          className="mt-8 border-t border-slate-200 pt-6"
          aria-label="Announcement editor"
        >
          <label className={fieldLabelClassNames}>
            Your announcement
            <textarea
              ref={draftRef}
              className={`${textFieldClassNames} min-h-56 bg-white`}
              placeholder="Write your announcement, or use a suggested draft."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
        </section>
      </div>
    </DemoFrame>
  )
}
