import { useState, type FormEvent } from 'react'
import { DemoFrame } from '../../components/demo-frame'
import { ExperimentalBadge } from '../../components/experimental-badge'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  fieldLabelClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { useWebmcpImperative } from './use-webmcp-imperative'

export function WebmcpImperativeDemo({ accent }: { accent: DemoAccent }) {
  const packing = useWebmcpImperative()
  const [name, setName] = useState('')
  const packed = packing.items.filter((item) => item.packed).length
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (packing.addFromPerson(name)) setName('')
  }
  return (
    <DemoFrame
      accent={accent}
      title="Imperative WebMCP"
      description="A packing list you and your assistant can keep up to date."
      headerDetails={<ExperimentalBadge />}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Weekend away · Local demo
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            Ready for the weekend?
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Keep the essentials together. Changes stay on this page.
          </p>
        </header>
        <form
          onSubmit={handleSubmit}
          className="flex flex-wrap items-end gap-3"
          aria-label="Add packing item"
        >
          <label className={`${fieldLabelClassNames} min-w-0 flex-1 basis-48`}>
            What are you bringing?
            <input
              name="item"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              className={textFieldClassNames}
              placeholder="For example, sunglasses"
            />
          </label>
          <button
            type="submit"
            className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
          >
            Add item
          </button>
        </form>
        <div role="status" className="mt-4 text-sm text-slate-600">
          {packing.notice}
        </div>
        {packing.error ? (
          <p role="alert" className="mt-3 text-sm text-brand-red">
            {packing.error}
          </p>
        ) : null}
        {packing.support === 'unavailable' ? (
          <p className="mt-3 text-xs text-slate-500">
            Assistant tools are unavailable here. You can still use the
            checklist.
          </p>
        ) : null}
        <section
          aria-label="Packing checklist"
          className="mt-7 border-t border-slate-200 pt-6"
        >
          <header className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-950">Your bag</h3>
            <span className="text-sm text-slate-500">
              {packed} of {packing.items.length} packed
            </span>
          </header>
          <ul className="space-y-2">
            {packing.items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-slate-200 px-4 py-3"
              >
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    aria-label={item.name}
                    checked={item.packed}
                    onChange={(event) =>
                      packing.setFromPerson(item.id, event.target.checked)
                    }
                    className="h-4 w-4 shrink-0 accent-brand-blue"
                  />
                  <span
                    className={`min-w-0 flex-1 break-words text-sm ${item.packed ? 'text-slate-500 line-through' : 'text-slate-900'}`}
                  >
                    {item.name}
                  </span>
                  {item.source === 'assistant' ? (
                    <span className="shrink-0 text-xs text-slate-500">
                      Assistant
                    </span>
                  ) : null}
                </label>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </DemoFrame>
  )
}
