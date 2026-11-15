import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { communityPosts, type CommunityPost } from './community-posts'
import type { DetectionResult } from './language-detector-api'
import { useLanguageDetector } from './use-language-detector'

export interface LabeledPost extends CommunityPost {
  candidates?: DetectionResult[]
}

export function useCommunityFeed() {
  const detector = useLanguageDetector()
  const [posts, setPosts] = useState<LabeledPost[]>(() => [...communityPosts])
  const [activePostId, setActivePostId] = useState<string | null>(null)
  const revision = useRef(0)
  const nextPost = useRef(0)
  const canDetect =
    detector.capability !== 'checking' && detector.capability !== 'unavailable'
  const busy = activePostId !== null

  useEffect(
    () => () => {
      revision.current += 1
    },
    [],
  )

  function cancel() {
    revision.current += 1
    detector.cancel()
    setActivePostId(null)
  }

  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') cancel()
  })
  useEffect(() => {
    if (!busy) return
    const onKeyDown = (event: KeyboardEvent) => onEscape(event)
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [busy])

  async function identify(pending: readonly LabeledPost[]) {
    if (!pending.length || !canDetect) return
    const request = ++revision.current
    // One detector, sequential calls, and an independent label per post. A
    // canceled batch retains labels already completed and leaves the rest retryable.
    for (const post of pending) {
      if (request !== revision.current) return
      setActivePostId(post.id)
      const candidates = await detector.detect(post.text)
      if (request !== revision.current) return
      if (candidates === undefined) break
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id ? { ...item, candidates } : item,
        ),
      )
    }
    if (request === revision.current) setActivePostId(null)
  }

  function publish(text: string) {
    if (busy || !text.trim()) return
    const post: LabeledPost = {
      id: `local-${++nextPost.current}`,
      author: 'You',
      initials: 'YO',
      text: text.trim(),
    }
    setPosts((current) => [post, ...current])
    // The local Post action is the user activation that may prepare the model.
    void identify([post])
  }

  return {
    posts,
    busy,
    activePostId,
    canDetect,
    error: detector.error,
    hasUnlabeledPosts: posts.some((post) => post.candidates === undefined),
    identifyAll: () =>
      identify(posts.filter((post) => post.candidates === undefined)),
    publish,
    cancel,
  }
}
