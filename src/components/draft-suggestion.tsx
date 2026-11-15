import {
  primaryButtonClassNames,
  softBoxClassNames,
  type DemoAccent,
} from '../theme/accent'
import { primaryButtonShellClassNames } from '../theme/field-styles'

// Shared presentation only. Each editor owns replacement, invalidation, and focus.
export function DraftSuggestion({
  accent,
  label,
  text,
  applyLabel,
  onApply,
  onDiscard,
}: {
  accent: DemoAccent
  label: string
  text: string
  applyLabel: string
  onApply: () => void
  onDiscard: () => void
}) {
  return (
    <section
      aria-label={label}
      className={`mt-6 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
    >
      <h4 className="text-xs font-semibold text-slate-500">AI suggestion</h4>
      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
        {text.trimEnd()}
      </p>
      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-white"
          onClick={onDiscard}
        >
          Discard
        </button>
        <button
          type="button"
          className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
          onClick={onApply}
        >
          {applyLabel}
        </button>
      </div>
    </section>
  )
}
