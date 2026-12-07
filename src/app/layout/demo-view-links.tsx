import { demoHash, type DemoId, type DemoView } from '../navigation'

const views = [
  { id: 'practical', label: 'Practical example' },
  { id: 'playground', label: 'API playground' },
] as const

export function DemoViewLinks({ demoId, view }: { demoId: DemoId; view: DemoView }) {
  return (
    <nav aria-label="Example view" className="mb-5">
      <ul className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-300 bg-white p-1">
        {views.map(({ id, label }) => (
          <li key={id}>
            <a
              aria-current={id === view ? 'page' : undefined}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 aria-[current=page]:bg-brand-blue aria-[current=page]:text-white"
              href={demoHash(demoId, id)}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
