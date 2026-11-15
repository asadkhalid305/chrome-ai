import { accentSoftFillClassNames, type DemoAccent } from '../../theme/accent'
import { describeLanguage } from './language-label'
import type { LabeledPost } from './use-community-feed'

export function CommunityPostCard({
  post,
  accent,
  pending,
}: {
  post: LabeledPost
  accent: DemoAccent
  pending: boolean
}) {
  const detection =
    post.candidates === undefined ? null : describeLanguage(post.candidates)
  return (
    <article
      aria-label={`Post by ${post.author}`}
      aria-busy={pending}
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex size-10 items-center justify-center rounded-full text-xs font-bold text-slate-800 ${accentSoftFillClassNames[accent]}`}
          >
            {post.initials}
          </span>
          <div>
            <h4 className="font-semibold text-slate-950">{post.author}</h4>
            <p className="text-xs text-slate-500">
              {post.author === 'You'
                ? 'Local post'
                : 'Neighborhood · Sample post'}
            </p>
          </div>
        </div>
        {detection ? (
          <details className="max-w-full text-sm">
            <summary className="cursor-pointer rounded-full border border-slate-200 px-3 py-1 text-slate-600">
              {detection.label}
            </summary>
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              {detection.candidates.length ? (
                <ol className="space-y-2" aria-label="Language confidence">
                  {detection.candidates.map((candidate, index) => (
                    <li
                      key={`${candidate.code}-${index}`}
                      className="flex justify-between gap-6"
                    >
                      <span>{candidate.name}</span>
                      <span className="tabular-nums text-slate-500">
                        {(candidate.confidence * 100).toFixed(1)}%
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-slate-500">No language identified.</p>
              )}
            </div>
          </details>
        ) : (
          <span className="py-1 text-xs text-slate-400">Unlabeled</span>
        )}
      </header>
      <p
        dir="auto"
        lang={detection?.language}
        className="mt-4 whitespace-pre-wrap break-words text-base leading-7 text-slate-700"
      >
        {post.text}
      </p>
    </article>
  )
}
