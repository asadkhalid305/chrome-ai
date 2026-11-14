import { use, type ReactNode } from 'react'

import { RevealContext } from '../app/reveal-context'
import { demoSectionClassNames, type DemoAccent } from '../theme/accent'
import { ApiAvailabilityInfo, type ApiAvailability } from './api-availability'
import { DemoFrame } from './demo-frame'

interface DemoSectionProps {
  accent: DemoAccent
  eyebrow: string
  title: string
  description: string
  availability: ApiAvailability
  children: ReactNode
  codePath: string
  lifecycleNote: string
}

export function DemoSection({
  accent,
  eyebrow,
  title,
  description,
  availability,
  children,
  codePath,
  lifecycleNote,
}: DemoSectionProps) {
  const accentClasses = demoSectionClassNames[accent]
  // The availability block names Chrome versions and flags, so it is part of
  // the reveal rather than shown by default.
  const revealed = use(RevealContext)

  return (
    <DemoFrame
      accent={accent}
      title={title}
      description={description}
      eyebrow={eyebrow}
      headerDetails={
        revealed ? <ApiAvailabilityInfo availability={availability} /> : null
      }
    >
      {children}

      <dl
        className={`mt-8 grid gap-4 border-t pt-5 text-sm text-slate-600 lg:grid-cols-2 ${accentClasses.divider}`}
      >
        <div>
          <dt className="font-semibold text-slate-900">Code path</dt>
          <dd className="mt-1 font-mono text-xs leading-5">{codePath}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-900">Lifecycle note</dt>
          <dd className="mt-1">{lifecycleNote}</dd>
        </div>
      </dl>
    </DemoFrame>
  )
}
