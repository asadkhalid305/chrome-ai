import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'

import {
  demoSectionClassNames,
  primaryButtonClassNames,
  type DemoAccent,
} from '../../theme/accent'
import {
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { ArticleReader } from './article-reader'
import { articleBlocks } from './sample-article'
import { useSelectionTranslation } from './use-selection-translation'
import { useTranslator } from './use-translator'

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
]

export function TranslatorDemo({ accent }: { accent: DemoAccent }) {
  const [targetLanguage, setTargetLanguage] = useState('en')
  const languageSelectRef = useRef<HTMLSelectElement>(null)
  const previousLanguage = useRef(targetLanguage)
  useLayoutEffect(() => {
    // Pair changes remount the reader; return focus to the initiating control.
    if (previousLanguage.current !== targetLanguage)
      languageSelectRef.current?.focus()
    previousLanguage.current = targetLanguage
  }, [targetLanguage])
  return (
    <TranslatorReader
      key={targetLanguage}
      accent={accent}
      targetLanguage={targetLanguage}
      onLanguageChange={setTargetLanguage}
      languageSelectRef={languageSelectRef}
    />
  )
}

function TranslatorReader({
  accent,
  targetLanguage,
  onLanguageChange,
  languageSelectRef,
}: {
  accent: DemoAccent
  targetLanguage: string
  onLanguageChange: (language: string) => void
  languageSelectRef: RefObject<HTMLSelectElement | null>
}) {
  const translator = useTranslator({ sourceLanguage: 'de', targetLanguage })
  const [articleRunning, setArticleRunning] = useState(false)
  const [translatedBlocks, setTranslatedBlocks] = useState<string[] | null>(
    null,
  )
  const revision = useRef(0)
  useEffect(
    () => () => {
      revision.current += 1
    },
    [],
  )
  const canRun =
    translator.capability !== 'checking' &&
    translator.capability !== 'unavailable'
  const selection = useSelectionTranslation({
    enabled: canRun && !translatedBlocks && !articleRunning,
    targetLanguage,
    prepare: translator.prepareSession,
    translate: translator.translateSelection,
    // Keep a user-started preparation available for the next selection or the
    // article action. Only inference belongs to the temporary selection.
    cancel: () => {
      if (translator.request === 'running') translator.cancel()
    },
  })

  function cancelArticle() {
    revision.current += 1
    translator.cancel()
    setArticleRunning(false)
  }

  useEffect(() => {
    if (!articleRunning) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelArticle()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [articleRunning])

  async function translateArticle() {
    selection.clear()
    const request = ++revision.current
    setArticleRunning(true)
    const blocks = await translator.translateArticle(articleBlocks)
    if (request !== revision.current) return
    setArticleRunning(false)
    if (blocks) setTranslatedBlocks(blocks)
  }

  const busy = selection.pending || articleRunning
  const accentClasses = demoSectionClassNames[accent]
  return (
    <section
      aria-busy={busy}
      className={`rounded-3xl border border-t-4 bg-brand-white p-6 shadow-sm sm:p-8 ${accentClasses.section} ${busy ? 'cursor-progress' : ''}`}
    >
      <header>
        <h2 className="text-2xl font-bold tracking-tight text-slate-950">
          Translator
        </h2>
        <p className="mt-3 max-w-3xl text-slate-600">
          Read a little Berlin story. Preview a selected passage in another
          language, or translate the whole article.
        </p>
      </header>
      <form
        className="mt-6 flex items-center justify-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (articleRunning) cancelArticle()
          else void translateArticle()
        }}
      >
        <label>
          <span className="sr-only">Translation language</span>
          <select
            ref={languageSelectRef}
            className={`${textFieldClassNames} bg-white text-sm`}
            value={targetLanguage}
            onChange={(event) => onLanguageChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault()
            }}
          >
            {languages.map((language) => (
              <option
                key={language.code}
                value={language.code}
                aria-label={language.name}
              >
                {language.code.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        {/* Separate identities prevent Revert from submitting the restored form. */}
        {translatedBlocks ? (
          <button
            key="revert"
            type="button"
            className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
            onClick={() => setTranslatedBlocks(null)}
          >
            Revert
          </button>
        ) : (
          <button
            key="translate"
            type="submit"
            className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
            disabled={!canRun}
            title={
              translator.capability === 'unavailable'
                ? 'Translation is unavailable in this browser.'
                : undefined
            }
          >
            {articleRunning ? 'Cancel' : 'Translate'}
          </button>
        )}
      </form>
      <span role="status" className="sr-only">
        {busy
          ? 'Translating…'
          : translatedBlocks
            ? 'Article translated.'
            : selection.preview
              ? 'Selection translated.'
              : 'Original German article.'}
      </span>
      {translator.error ? (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {translator.error}
        </p>
      ) : null}
      <ArticleReader
        accent={accent}
        translatedBlocks={translatedBlocks}
        targetLanguage={targetLanguage}
        bodyRef={selection.bodyRef}
        previewRef={selection.previewRef}
        preview={selection.preview}
      />
    </section>
  )
}
