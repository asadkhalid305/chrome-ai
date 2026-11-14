import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import {
  preserveExcerptWhitespace,
  readArticleSelection,
  type ArticleSelection,
} from './article-selection'

interface SelectionTranslationOptions {
  enabled: boolean
  targetLanguage: string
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
  const [message, setMessage] = useState('')
  const revision = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dragging = useRef(false)
  const active = useRef<ArticleSelection | null>(null)
  const cancelRef = useRef(options.cancel)
  cancelRef.current = options.cancel

  const clear = useCallback(() => {
    const hadSelection = active.current !== null
    revision.current += 1
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    active.current = null
    if (hadSelection) cancelRef.current()
    setPreview(null)
    setMessage('')
  }, [])

  const inspectSelection = useEffectEvent(() => {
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
    const next = readArticleSelection(root, selection)
    if (
      next &&
      next !== 'cross-paragraph' &&
      active.current &&
      next.paragraphId === active.current.paragraphId &&
      next.start === active.current.start &&
      next.end === active.current.end
    )
      return
    clear()
    if (next === 'cross-paragraph') {
      setMessage('Select text within one paragraph.')
      return
    }
    if (!next) return
    active.current = next
    const request = revision.current
    timer.current = setTimeout(async () => {
      timer.current = null
      setMessage('Translating selection…')
      const translation = await options.translate(next.text)
      if (revision.current !== request) return
      if (translation !== undefined && translation.trim()) {
        setPreview({
          ...next,
          translation: preserveExcerptWhitespace(next.text, translation),
        })
        setMessage(
          'Temporary translation. Clear the selection or press Escape to restore German.',
        )
      } else {
        active.current = null
        setMessage(
          'Selection translation did not complete. Select the text again to retry.',
        )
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
      inspectSelection()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clear()
        document.getSelection()?.removeAllRanges()
      }
    }
    const onSelectionChange = () => inspectSelection()
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('pointerup', onPointerUp)
    document.addEventListener('pointercancel', onPointerUp)
    document.addEventListener('selectionchange', onSelectionChange)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('pointercancel', onPointerUp)
      document.removeEventListener('selectionchange', onSelectionChange)
      document.removeEventListener('keydown', onKeyDown)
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

  return { bodyRef, previewRef, preview, message, clear }
}
