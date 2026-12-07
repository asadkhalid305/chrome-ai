import { navItemClassNames, softBoxClassNames, type DemoAccent } from '../../theme/accent'
import { demoHash, type DemoId, type DemoView } from '../navigation'

const views = [
  { id: 'practical', label: 'Practical example' },
  { id: 'playground', label: 'API playground' },
] as const

export function DemoViewLinks({
  accent,
  demoId,
  view,
}: {
  accent: DemoAccent
  demoId: DemoId
  view: DemoView
}) {
  return (
    <nav aria-label="Example view" className="mb-5">
      <ul className={`inline-flex flex-wrap gap-1 rounded-xl border p-1 ${softBoxClassNames[accent]}`}>
        {views.map(({ id, label }) => (
          <li key={id}>
            <a
              aria-current={id === view ? 'page' : undefined}
              className={`block rounded-lg border px-3 py-2 text-sm font-semibold ${id === view ? navItemClassNames[accent].active : 'border-transparent text-slate-700 hover:underline'}`}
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
