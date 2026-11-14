import type { ReactNode } from 'react'

import { demoSectionClassNames, type DemoAccent } from '../theme/accent'

interface DemoFrameProps {
  accent: DemoAccent
  title: string
  description: string
  children: ReactNode
  eyebrow?: string
  headerDetails?: ReactNode
  busy?: boolean
}

// Shared presentation only. Each experience owns its controls, feedback, and
// native API operation; lesson-specific details are composed by DemoSection.
export function DemoFrame({
  accent,
  title,
  description,
  children,
  eyebrow,
  headerDetails,
  busy,
}: DemoFrameProps) {
  const accentClasses = demoSectionClassNames[accent]
  return (
    <section
      aria-busy={busy}
      className={`rounded-3xl border border-t-4 bg-brand-white p-6 shadow-sm sm:p-8 ${accentClasses.section} ${busy ? 'cursor-progress' : ''}`}
    >
      <header className="mb-6">
        {eyebrow ? (
          <p
            className={`text-sm font-bold uppercase tracking-[0.18em] ${accentClasses.eyebrow}`}
          >
            {eyebrow}
          </p>
        ) : null}
        <h2
          className={`${eyebrow ? 'mt-2 ' : ''}text-2xl font-bold tracking-tight text-slate-950`}
        >
          {title}
        </h2>
        <p className="mt-3 max-w-3xl text-slate-600">{description}</p>
        {headerDetails}
      </header>
      {children}
    </section>
  )
}
