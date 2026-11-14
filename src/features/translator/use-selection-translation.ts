import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import {
  expandToSentences,
  preserveExcerptWhitespace,
  readArticleSelection,
  type ArticleSelection,
} from './article-selection'

interface SelectionTranslationOptions {
  enabled: boolean
  targetLanguage: string
  prepare: () => Promise<boolean>
  translate: (text: string) => Promise<string | undefined>
  cancel: () => void
}

export interface SelectionPreview extends ArticleSelection {
  translation: string
}

export function useSelectionTranslation(options: SelectionTranslationOptions) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLSpanElement>(null)
  const [preview, setPreview] = useState<SelectionPreview | null>(null)
  const [pending, setPending] = useState(false)
  const prepared = useRef(false)
  const revision = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dragging = useRef(false)
  const active = useRef<ArticleSelection | null>(null)
  const cancelRef = useRef(options.cancel)
  // clear() also runs from form handlers. Update the callback after commit so
  // an abandoned render cannot change which active request it cancels.
  useLayoutEffect(() => {
    cancelRef.current = options.cancel
  }, [options.cancel])

  const clear = useCallback(() => {
    const hadSelection = active.current !== null
    revision.current += 1
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    active.current = null
    if (hadSelection) cancelRef.current()
    setPreview(null)
    setPending(false)
  }, [])

  const inspectSelection = useEffectEvent((userGesture = false) => {
    const root = bodyRef.current
    if (!root || dragging.current) return
    const selection = document.getSelection()
    if (preview) {
      // React replaced the excerpt, then the layout effect selected its new
      // text. That script-generated selectionchange is not a new request.
      const node = previewRef.current
      if (
        node &&
        selection &&
        !selection.isCollapsed &&
        node.contains(selection.anchorNode) &&
        node.contains(selection.focusNode) &&
        selection.toString() === preview.translation
      )
        return
      clear()
      return
    }
    const raw = readArticleSelection(root, selection)
    const paragraph =
      raw && raw !== 'cross-paragraph'
        ? root.querySelector(`[data-paragraph="${raw.paragraphId}"]`)
            ?.textContent
        : null
    const next =
      raw && raw !== 'cross-paragraph' && paragraph
        ? expandToSentences(raw, paragraph)
        : null
    if (
      next &&
      active.current &&
      next.paragraphId === active.current.paragraphId &&
      next.start === active.current.start &&
      next.end === active.current.end
    )
      return
    clear()
    if (!next || (!userGesture && !prepared.current)) return
    active.current = next
    const request = revision.current
    setPending(true)
    // Start creation inside pointerup/keyup, while transient user activation is
    // still present. No model is prepared on mount or on an unrelated click.
    const preparation = options.prepare()
    timer.current = setTimeout(async () => {
      timer.current = null
      const ready = await preparation
      if (revision.current !== request) return
      prepared.current = ready
      const translation = ready ? await options.translate(next.text) : undefined
      if (revision.current !== request) return
      setPending(false)
      if (translation !== undefined && translation.trim()) {
        setPreview({
          ...next,
          translation: preserveExcerptWhitespace(next.text, translation),
        })
      } else {
        active.current = null
      }
    }, 400)
  })

  useEffect(() => {
    if (!options.enabled) return
    const onPointerDown = () => {
      dragging.current = true
      clear()
    }
    const onPointerUp = () => {
      dragging.current = false
      inspectSelection(true)
    }
    const onPointerCancel = () => {
      dragging.current = false
      clear()
      // Clear only our article's canceled selection so a later selectionchange
      // cannot revive the abandoned run or start model preparation.
      const selection = document.getSelection()
      if (bodyRef.current?.contains(selection?.anchorNode ?? null)) {
        selection?.removeAllRanges()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clear()
        document.getSelection()?.removeAllRanges()
      }
    }
    const onSelectionChange = () => inspectSelection()
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') inspectSelection(true)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('pointerup', onPointerUp)
    document.addEventListener('pointercancel', onPointerCancel)
    document.addEventListener('selectionchange', onSelectionChange)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup', onKeyUp)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('pointercancel', onPointerCancel)
      document.removeEventListener('selectionchange', onSelectionChange)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
      revision.current += 1
      if (timer.current) clearTimeout(timer.current)
      active.current = null
      dragging.current = false
    }
  }, [options.enabled, options.targetLanguage, clear])

  useLayoutEffect(() => {
    const text = previewRef.current?.firstChild
    if (!preview || !text) return
    const selection = document.getSelection()
    if (preview.backward)
      selection?.setBaseAndExtent(text, text.textContent!.length, text, 0)
    else selection?.setBaseAndExtent(text, 0, text, text.textContent!.length)
  }, [preview])

  return { bodyRef, previewRef, preview, pending, clear }
}
