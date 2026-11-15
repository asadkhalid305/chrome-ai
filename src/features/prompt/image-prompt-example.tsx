import { useEffect, useRef, useState } from 'react'
import { useEscapeAction } from '../../components/use-escape-action'
import {
  primaryButtonClassNames,
  softBoxClassNames,
  type DemoAccent,
} from '../../theme/accent'
import {
  cancelButtonClassNames,
  primaryButtonShellClassNames,
} from '../../theme/field-styles'
import { useImagePrompt } from './use-image-prompt'

export function ImagePromptExample({ accent }: { accent: DemoAccent }) {
  const model = useImagePrompt()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const busy = model.request === 'running'
  useEscapeAction(busy, model.cancel)
  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  function reset() {
    model.clear()
    setFile(null)
    setLoaded(false)
    setFileError(null)
    if (fileRef.current) fileRef.current.value = ''
  }
  return (
    <section
      aria-labelledby="image-prompt-heading"
      aria-busy={busy}
      className={`mt-12 border-t border-slate-200 pt-10 ${busy ? 'cursor-progress' : ''}`}
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        Image input
      </p>
      <h3
        id="image-prompt-heading"
        className="mt-2 text-xl font-bold text-slate-950"
      >
        Alt text for a photo
      </h3>
      <p className="mt-2 text-sm text-slate-600">
        Choose a local image and draft a description for it.
      </p>
      <form
        className="mt-5 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (file && loaded && !busy) void model.describe(file)
        }}
      >
        <label className="block text-sm font-semibold text-slate-800">
          Choose image
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="mt-2 block w-full rounded-xl border border-slate-300 p-3 text-sm font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2"
            onChange={(event) => {
              const next = event.target.files?.[0]
              model.clear()
              setFile(null)
              setLoaded(false)
              setFileError(null)
              if (!next) return
              if (
                !['image/png', 'image/jpeg', 'image/webp'].includes(
                  next.type,
                ) ||
                next.size > 10 * 1024 * 1024
              ) {
                setFileError('Choose a PNG, JPEG, or WebP image up to 10 MB.')
                return
              }
              setFile(next)
            }}
          />
        </label>
        {preview ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <img
              key={preview}
              src={preview}
              alt="Selected image preview"
              className="mx-auto max-h-72 max-w-full rounded-lg object-contain"
              onLoad={() => setLoaded(true)}
              onError={() => {
                setLoaded(false)
                setFileError(
                  'This image could not be opened. Choose another file.',
                )
              }}
            />
          </div>
        ) : null}
        {file ? (
          <p className="break-words text-xs text-slate-500">{file.name}</p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          {file ? (
            <button
              type="button"
              className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              onClick={reset}
            >
              Remove image
            </button>
          ) : null}
          {busy ? (
            <button
              type="button"
              className={cancelButtonClassNames}
              onClick={model.cancel}
            >
              Cancel image
            </button>
          ) : null}
          <button
            type="submit"
            className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
            disabled={
              !file ||
              !loaded ||
              busy ||
              model.capability === 'checking' ||
              model.capability === 'unavailable'
            }
          >
            Draft alt text
          </button>
        </div>
      </form>
      <span role="status" className="sr-only">
        {busy
          ? 'Describing image…'
          : model.request === 'canceled'
            ? 'Image description canceled.'
            : model.output
              ? 'Alt text ready.'
              : 'Image example ready.'}
      </span>
      {fileError || model.error ? (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {fileError || model.error}
        </p>
      ) : null}
      {model.capability === 'unavailable' ? (
        <p className="mt-4 text-sm text-slate-500">
          Image prompting is unavailable in this browser.
        </p>
      ) : null}
      {model.output ? (
        <section
          aria-label="Alt text draft"
          className={`mt-5 rounded-2xl border p-5 ${softBoxClassNames[accent]}`}
        >
          <p className="text-xs text-slate-500">AI alt text · Draft</p>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
            {model.output.trimEnd()}
          </p>
        </section>
      ) : null}
    </section>
  )
}
