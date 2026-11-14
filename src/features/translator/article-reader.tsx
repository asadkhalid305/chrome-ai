import type { RefObject } from 'react'

import { accentSoftFillClassNames, type DemoAccent } from '../../theme/accent'
import { splitParagraph } from './article-selection'
import { sampleArticle } from './sample-article'
import type { SelectionPreview } from './use-selection-translation'

interface ArticleReaderProps {
  accent: DemoAccent
  translatedBlocks: string[] | null
  targetLanguage: string
  bodyRef: RefObject<HTMLDivElement | null>
  previewRef: RefObject<HTMLSpanElement | null>
  preview: SelectionPreview | null
}

export function ArticleReader({
  accent,
  translatedBlocks,
  targetLanguage,
  bodyRef,
  previewRef,
  preview,
}: ArticleReaderProps) {
  return (
    <article
      className="mx-auto mt-8 max-w-2xl"
      lang={translatedBlocks ? targetLanguage : 'de'}
      aria-label="Sample magazine article"
    >
      <header className="border-b border-slate-200 pb-6">
        <p
          className="text-xs font-bold uppercase tracking-widest text-slate-500"
          lang="en"
        >
          Berlin journal · Fictional sample
        </p>
        <h3 className="mt-4 font-serif text-3xl font-semibold leading-tight text-slate-950 sm:text-4xl">
          {translatedBlocks?.[0] ?? sampleArticle.title}
        </h3>
        <p className="mt-4 text-lg leading-8 text-slate-600">
          {translatedBlocks?.[1] ?? sampleArticle.introduction}
        </p>
      </header>
      <div
        ref={bodyRef}
        className="space-y-6 py-6 font-serif text-lg leading-9 text-slate-800"
        tabIndex={0}
        aria-label="Article body"
        aria-describedby="selection-instructions"
      >
        {sampleArticle.paragraphs.map((original, index) => {
          const currentPreview =
            preview?.paragraphId === index && !translatedBlocks ? preview : null
          const [before, after] = currentPreview
            ? splitParagraph(original, currentPreview)
            : ['', '']
          return (
            <p key={index} data-paragraph={index}>
              {currentPreview ? (
                <>
                  {before}
                  <span
                    ref={previewRef}
                    lang={targetLanguage}
                    className={`rounded text-slate-950 ${accentSoftFillClassNames[accent]}`}
                  >
                    {currentPreview.translation}
                  </span>
                  {after}
                </>
              ) : (
                (translatedBlocks?.[index + 2] ?? original)
              )}
            </p>
          )
        })}
      </div>
    </article>
  )
}
