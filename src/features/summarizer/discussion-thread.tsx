import { accentSoftFillClassNames, type DemoAccent } from '../../theme/accent'
import type { DiscussionReply } from './discussion'

export function DiscussionThread({
  replies,
  accent,
}: {
  replies: readonly DiscussionReply[]
  accent: DemoAccent
}) {
  return (
    <ol
      className="divide-y divide-slate-200 rounded-2xl border border-slate-200"
      aria-label="Discussion replies"
    >
      {replies.map((reply) => (
        <li key={reply.id} className="p-5 sm:p-6">
          <article aria-label={`Message from ${reply.author}`}>
            <header className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex size-9 items-center justify-center rounded-full text-xs font-bold text-slate-800 ${accentSoftFillClassNames[accent]}`}
              >
                {reply.initials}
              </span>
              <h4 className="font-semibold text-slate-900">{reply.author}</h4>
            </header>
            <p
              className="mt-3 whitespace-pre-wrap break-words text-base leading-7 text-slate-700"
              dir="auto"
            >
              {reply.text}
            </p>
          </article>
        </li>
      ))}
    </ol>
  )
}
