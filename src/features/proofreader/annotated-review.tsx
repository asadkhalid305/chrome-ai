import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useEscapeAction } from '../../components/use-escape-action'
import type { CorrectionGroup } from './correction-ranges'
import './correction-tooltip.css'

export function AnnotatedReview({
  input,
  groups,
}: {
  input: string
  groups: readonly CorrectionGroup[]
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const anchorRef = useRef<HTMLButtonElement | null>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const active = activeIndex === null ? null : groups[activeIndex]

  function cancelClose() {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = null
  }
  function close() {
    cancelClose()
    setActiveIndex(null)
  }
  function open(index: number, anchor: HTMLButtonElement) {
    cancelClose()
    anchorRef.current = anchor
    setActiveIndex(index)
  }
  function scheduleClose() {
    cancelClose()
    // Allow the pointer to cross from the underline into its hover box.
    timerRef.current = setTimeout(() => {
      if (document.activeElement !== anchorRef.current) setActiveIndex(null)
    }, 150)
  }
  useEscapeAction(active !== null, close)
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    },
    [],
  )
  useEffect(() => {
    if (activeIndex === null) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (
        !anchorRef.current?.contains(target) &&
        !tooltipRef.current?.contains(target)
      )
        setActiveIndex(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [activeIndex])
  useLayoutEffect(() => {
    const node = tooltipRef.current
    if (!active || !node) return
    // Native top-layer popovers avoid clipping by the app's scroll container.
    // CSS anchors follow the active underline during scrolling and resizing.
    node.showPopover?.()
    return () => node.hidePopover?.()
  }, [active])

  let cursor = 0
  const parts = groups.map((group, index) => {
    const prefix = input.slice(cursor, group.start)
    const flagged = input.slice(group.start, group.end)
    cursor = group.end
    return (
      <Fragment key={`${group.start}-${group.end}`}>
        {prefix}
        <button
          type="button"
          className={`cursor-help rounded-sm text-left underline decoration-brand-red decoration-wavy underline-offset-4 hover:bg-brand-red/5 focus:bg-brand-red/5 ${group.start === group.end ? 'inline-block h-5 w-2 border-b-2 border-dotted border-brand-red align-text-bottom' : 'inline'} ${activeIndex === index ? 'proofreader-anchor' : ''}`}
          aria-label={
            flagged ? `Suggestion for “${flagged}”` : 'Suggested insertion'
          }
          aria-describedby={
            activeIndex === index ? 'proofreader-correction-tooltip' : undefined
          }
          onMouseEnter={(event) => open(index, event.currentTarget)}
          onMouseLeave={scheduleClose}
          onFocus={(event) => open(index, event.currentTarget)}
          onBlur={scheduleClose}
          onClick={(event) => open(index, event.currentTarget)}
        >
          {flagged}
        </button>
      </Fragment>
    )
  })
  return (
    <>
      <p
        className="whitespace-pre-wrap break-words text-base leading-8 text-slate-700"
        data-testid="annotated-review"
      >
        {parts}
        {input.slice(cursor)}
      </p>
      {active ? (
        <div
          ref={tooltipRef}
          id="proofreader-correction-tooltip"
          role="tooltip"
          popover="manual"
          className="proofreader-tooltip w-64 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 shadow-xl"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          {active.corrections.map((correction, index) => (
            <div
              key={index}
              className={index ? 'mt-3 border-t border-slate-100 pt-3' : ''}
            >
              <p className="text-xs text-slate-500">
                {correction.startIndex === correction.endIndex
                  ? 'Insert'
                  : correction.correction
                    ? 'Replace with'
                    : 'Remove this text'}
              </p>
              {correction.correction ? (
                <p className="mt-1 whitespace-pre-wrap break-words font-semibold text-brand-green">
                  {correction.correction}
                </p>
              ) : (
                <p className="mt-1 break-words line-through">
                  {input.slice(correction.startIndex, correction.endIndex)}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}
