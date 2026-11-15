import { useRef, useState } from 'react'

import { DemoFrame } from '../../components/demo-frame'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { CommunityPostCard } from './community-post'
import { useCommunityFeed } from './use-community-feed'

export function LanguageDetectorDemo({ accent }: { accent: DemoAccent }) {
  const [draft, setDraft] = useState('')
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const feed = useCommunityFeed()
  const buttonClass = `${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`

  return (
    <DemoFrame
      accent={accent}
      title="Language Detector"
      description="Conversations from around the neighborhood."
      busy={feed.busy}
    >
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Local board</h3>
          <button
            type="button"
            className={buttonClass}
            disabled={
              !feed.busy && (!feed.canDetect || !feed.hasUnlabeledPosts)
            }
            title={
              !feed.canDetect
                ? 'Language detection is unavailable in this browser.'
                : undefined
            }
            onClick={() => {
              if (feed.busy) feed.cancel()
              else void feed.identifyAll()
            }}
          >
            {feed.busy ? 'Cancel' : 'Detect languages'}
          </button>
        </div>
        <form
          className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim() || feed.busy) return
            feed.publish(draft)
            setDraft('')
            composerRef.current?.focus()
          }}
        >
          <label>
            <span className="sr-only">New post</span>
            <textarea
              ref={composerRef}
              className={`${textFieldClassNames} min-h-24 w-full resize-y bg-white`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="What’s happening in your neighborhood?"
            />
          </label>
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className={buttonClass}
              disabled={!draft.trim() || feed.busy}
            >
              Post
            </button>
          </div>
        </form>
        <span role="status" className="sr-only">
          {feed.busy ? 'Identifying language…' : 'Feed ready.'}
        </span>
        {feed.error ? (
          <p role="alert" className="mb-4 text-sm text-brand-red">
            {feed.error}
          </p>
        ) : null}
        <div className="space-y-4">
          {feed.posts.map((post) => (
            <CommunityPostCard
              key={post.id}
              post={post}
              accent={accent}
              pending={feed.activePostId === post.id}
            />
          ))}
        </div>
      </div>
    </DemoFrame>
  )
}
