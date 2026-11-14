import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'

import { CapabilityStatus } from '../../components/capability-status'
import { DemoSection } from '../../components/demo-section'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  cancelButtonClassNames,
  fieldLabelClassNames,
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
    // The pair-specific reader remounts; keep keyboard focus on the control
    // that requested that replacement rather than losing it to the document.
    if (previousLanguage.current !== targetLanguage)
      languageSelectRef.current?.focus()
    previousLanguage.current = targetLanguage
  }, [targetLanguage])
  // Remount the reader when the pair changes: all presentation state and DOM
  // snapshots belong to the session that produced them.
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
  const [selectionEnabled, setSelectionEnabled] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [articleRunning, setArticleRunning] = useState(false)
  const [translatedBlocks, setTranslatedBlocks] = useState<string[] | null>(
    null,
  )
  const [notice, setNotice] = useState('')
  const revision = useRef(0)
  useEffect(
    () => () => {
      revision.current += 1
    },
    [],
  )
  const selection = useSelectionTranslation({
    enabled: selectionEnabled && !translatedBlocks && !articleRunning,
    targetLanguage,
    translate: translator.translateSelection,
    cancel: translator.cancel,
  })
  const canRun =
    translator.capability !== 'checking' &&
    translator.capability !== 'unavailable'
  const buttonClass = `${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`

  function cancelWork() {
    revision.current += 1
    selection.clear()
    translator.cancel()
    setPreparing(false)
    setArticleRunning(false)
    setNotice('Translation canceled. The original article is unchanged.')
  }

  async function enableSelection() {
    const request = ++revision.current
    setPreparing(true)
    setNotice('Preparing selection translation…')
    const ready = await translator.prepareSession()
    if (request !== revision.current) return
    setPreparing(false)
    setSelectionEnabled(ready)
    setNotice(
      ready
        ? 'Selection translation enabled. Select text within one paragraph.'
        : 'Preparation did not complete. Choose Enable selection translation to retry.',
    )
  }

  async function translateArticle() {
    selection.clear()
    const request = ++revision.current
    setPreparing(false)
    setArticleRunning(true)
    setNotice(
      'Translating the article. German stays visible until every block is ready.',
    )
    const blocks = await translator.translateArticle(articleBlocks)
    if (request !== revision.current) return
    setArticleRunning(false)
    if (blocks) {
      setTranslatedBlocks(blocks)
      setSelectionEnabled(true)
      setNotice(
        'Article translated. Selection previews are paused until you revert to German.',
      )
    } else
      setNotice(
        'Article translation did not complete. Choose Translate article to retry.',
      )
  }

  return (
    <DemoSection
      accent={accent}
      eyebrow="API 1"
      title="Translator"
      description="Read a little Berlin story. Preview a selected passage in another language, or translate the whole article."
      availability={{
        status: 'stable',
        summary: 'Stable since Chrome 138 on supported desktop Chrome.',
      }}
      codePath="translator-api.ts → use-translator.ts → translator-demo.tsx"
      lifecycleNote="One session per language pair. Selection changes cancel stale work; changing the target language or leaving this tab destroys the session."
      teachingDetails={
        <>
          <p>
            German is the known source language. Enable selection translation
            prepares a session after your click; selecting text then translates
            only that excerpt after a 400 ms pause. Clearing the selection
            restores the original. Whole-article translation reuses the session
            and commits all blocks together.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
            <code>{`const translator = await Translator.create({\n  sourceLanguage: 'de',\n  targetLanguage: 'en',\n  monitor,\n  signal,\n})\nconst result = await translator.translate(selectedText, { signal })\n// Reuse this session; destroy it when its owner unmounts.\ntranslator.destroy()`}</code>
          </pre>
          <p className="mt-3">
            The adapter checks availability and monitors downloads. The hook
            owns the native operation; the selection controller owns browser
            ranges. Output is plain text, not HTML. Short excerpts can lose
            context and translation quality varies.
          </p>
          <a
            className="mt-3 inline-block font-semibold text-brand-blue underline"
            href="#docs/translator"
          >
            Read the Translator guide
          </a>
        </>
      }
    >
      <CapabilityStatus
        capability={translator.capability}
        downloadProgress={translator.downloadProgress}
      />
      <form
        className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        onSubmit={(event) => {
          event.preventDefault()
          void translateArticle()
        }}
      >
        <label className={fieldLabelClassNames}>
          Translate into
          <select
            ref={languageSelectRef}
            onKeyDown={(event) => {
              // Choosing a language must not submit the translation form.
              if (event.key === 'Enter') event.preventDefault()
            }}
            className={`${textFieldClassNames} bg-white`}
            value={targetLanguage}
            onChange={(event) => onLanguageChange(event.target.value)}
          >
            {languages.map((language) => (
              <option key={language.code} value={language.code}>
                {language.name}
              </option>
            ))}
          </select>
        </label>
        {translatedBlocks ? (
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setTranslatedBlocks(null)
              setNotice(
                'Original German restored. Selection translation enabled.',
              )
            }}
          >
            Revert to German
          </button>
        ) : (
          <>
            <button
              type="submit"
              className={buttonClass}
              disabled={!canRun || articleRunning}
            >
              Translate article
            </button>
            <button
              type="button"
              className="rounded-xl border border-slate-400 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
              disabled={!canRun || preparing || articleRunning}
              onClick={() => {
                if (selectionEnabled) {
                  selection.clear()
                  setSelectionEnabled(false)
                  setNotice('Selection translation disabled.')
                } else void enableSelection()
              }}
            >
              {selectionEnabled
                ? 'Disable selection translation'
                : 'Enable selection translation'}
            </button>
          </>
        )}
        {preparing || articleRunning || translator.request === 'running' ? (
          <button
            type="button"
            className={cancelButtonClassNames}
            onClick={cancelWork}
          >
            Cancel
          </button>
        ) : null}
      </form>
      <p
        id="selection-instructions"
        className="mt-4 text-sm leading-6 text-slate-600"
      >
        Enable previews, then select text within one paragraph. Clear the
        selection or press Escape to restore German.
      </p>
      <p
        role="status"
        className="mt-2 min-h-6 text-sm font-medium text-slate-700"
      >
        {selection.message ||
          notice ||
          'The original article is ready to read.'}
      </p>
      {translator.error ? (
        <p role="alert" className="mt-2 text-sm text-brand-red">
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
    </DemoSection>
  )
}
