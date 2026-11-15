import { useEffect, useRef, useState } from 'react'

import { useEscapeAction } from '../../components/use-escape-action'
import {
  discussionReplies,
  discussionText,
  type DiscussionReply,
} from './discussion'
import { useSummarizer } from './use-summarizer'

interface DiscussionSummary {
  text: string
  replyCount: number
}

export function useDiscussionSummary() {
  const summarizer = useSummarizer()
  const [replies, setReplies] = useState<DiscussionReply[]>(() => [
    ...discussionReplies,
  ])
  const [summary, setSummary] = useState<DiscussionSummary | null>(null)
  const revision = useRef(0)
  const nextReply = useRef(0)
  const busy = summarizer.request === 'running'
  const canSummarize =
    summarizer.capability !== 'checking' &&
    summarizer.capability !== 'unavailable'
  useEffect(
    () => () => {
      revision.current += 1
    },
    [],
  )

  function cancel() {
    revision.current += 1
    summarizer.cancel()
  }
  useEscapeAction(busy, cancel)

  async function catchUp() {
    if (!canSummarize) return
    const request = ++revision.current
    // A summary belongs to this exact snapshot, not to replies added while
    // inference is running. Keep the previous summary visible during refresh.
    const snapshot = replies
    const text = await summarizer.summarize(discussionText(snapshot))
    if (request !== revision.current || text === undefined) return
    setSummary({ text, replyCount: snapshot.length })
  }

  function addReply(text: string) {
    if (!text.trim()) return
    cancel()
    const reply: DiscussionReply = {
      id: `local-${++nextReply.current}`,
      author: 'You',
      initials: 'YO',
      text: text.trim(),
    }
    setReplies((current) => [...current, reply])
  }

  function dismissSummary() {
    cancel()
    setSummary(null)
  }

  return {
    replies,
    summary,
    busy,
    canSummarize,
    catchUp,
    cancel,
    addReply,
    dismissSummary,
    newReplyCount: summary ? replies.length - summary.replyCount : 0,
    error: summarizer.error,
  }
}
