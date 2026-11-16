import { useRef, useState, type FormEvent } from 'react'
import { DemoFrame } from '../../components/demo-frame'
import { ExperimentalBadge } from '../../components/experimental-badge'
import { primaryButtonClassNames, type DemoAccent } from '../../theme/accent'
import {
  fieldLabelClassNames,
  primaryButtonShellClassNames,
  textFieldClassNames,
} from '../../theme/field-styles'
import { useWebmcpDeclarative } from './use-webmcp-declarative'
import {
  readRepairDetails,
  repairConfirmation,
  repairItems,
  repairToolDescription,
  repairToolName,
  type RepairRequest,
  type RepairDetails,
} from './repair-request'

export function WebmcpDeclarativeDemo({ accent }: { accent: DemoAccent }) {
  const declarative = useWebmcpDeclarative(repairToolName)
  const [requests, setRequests] = useState<RepairRequest[]>([])
  const nextId = useRef(0)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // respondWith must be called synchronously on the native event, after
    // preventDefault. There is no backend submission or navigation.
    event.preventDefault()
    const native = event.nativeEvent as SubmitEvent
    let details: RepairDetails
    try {
      details = readRepairDetails(new FormData(event.currentTarget))
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : 'The request could not be added.'
      declarative.reportError(message)
      if (native.agentInvoked)
        native.respondWith?.(Promise.reject(new Error(message)))
      return
    }
    const request: RepairRequest = {
      ...details,
      id: `R-${String(++nextId.current).padStart(3, '0')}`,
      source: native.agentInvoked ? 'assistant' : 'you',
    }
    setRequests((current) => [request, ...current])
    const confirmation = repairConfirmation(request)
    declarative.reportSuccess(confirmation)
    if (native.agentInvoked) native.respondWith?.(Promise.resolve(confirmation))
  }

  return (
    <DemoFrame
      accent={accent}
      title="Declarative WebMCP"
      description="One repair desk, whether you fill the form or an assistant helps you."
      headerDetails={<ExperimentalBadge />}
    >
      <div className="mx-auto max-w-2xl">
        <header className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Community repair desk · Local demo
          </p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">
            Bring something back to life
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Add a bicycle or clothing repair to the queue. No request is sent to
            a service.
          </p>
        </header>
        {/* Uncontrolled fields retain browser-filled values through activation
          renders. FormData reads the actual values a person reviewed. No
          toolautosubmit: an assistant fill always waits for that review. */}
        <form
          aria-label="Repair request"
          className="grid gap-4"
          toolname={repairToolName}
          tooldescription={repairToolDescription}
          onSubmit={handleSubmit}
          onReset={declarative.reset}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={fieldLabelClassNames}>
              Your name
              <input
                className={`${textFieldClassNames} min-w-0`}
                name="name"
                required
                maxLength={80}
                autoComplete="off"
                toolparamdescription="Name for this local repair request, 1–80 characters."
              />
            </label>
            <label className={fieldLabelClassNames}>
              Item
              <select
                className={`${textFieldClassNames} bg-white`}
                name="item"
                required
                defaultValue="bicycle"
                toolparamdescription="Choose bicycle for bike repairs or clothing for simple sewing."
              >
                {repairItems.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={fieldLabelClassNames}>
            What needs fixing?
            <textarea
              className={`${textFieldClassNames} min-h-28`}
              name="details"
              required
              maxLength={1000}
              toolparamdescription="Describe the problem to review, 1–1000 characters. This demo does not schedule or perform repairs."
              placeholder="For example, the rear tire is flat."
            />
          </label>
          {declarative.activity === 'activated' ? (
            <p
              role="status"
              className="rounded-xl border border-brand-blue/20 bg-brand-blue/5 p-3 text-sm text-slate-700"
            >
              An assistant filled these details. Review them before adding the
              request.
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="reset"
              className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
            >
              Clear form
            </button>
            <button
              type="submit"
              className={`${primaryButtonClassNames[accent]} ${primaryButtonShellClassNames}`}
            >
              Add request
            </button>
          </div>
        </form>
        <div role="status" className="mt-4 text-sm text-slate-600">
          {declarative.activity === 'success'
            ? declarative.output
            : declarative.activity === 'canceled'
              ? 'Assistant fill canceled. You can edit the form or start again.'
              : ''}
        </div>
        {declarative.error ? (
          <p role="alert" className="mt-3 text-sm text-brand-red">
            {declarative.error}
          </p>
        ) : null}
        {declarative.support === 'unavailable' ? (
          <p className="mt-3 text-xs text-slate-500">
            Assistant tools are unavailable here. The form still works for you.
          </p>
        ) : null}
        <section
          className="mt-8 border-t border-slate-200 pt-6"
          aria-label="Repair queue"
        >
          <header className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-950">Repair queue</h3>
            <span className="text-xs text-slate-500">
              {requests.length} {requests.length === 1 ? 'request' : 'requests'}
            </span>
          </header>
          {requests.length ? (
            <ol aria-label="Repair requests" className="space-y-3">
              {requests.map((request) => (
                <li key={request.id}>
                  <article
                    aria-label={`Request ${request.id}`}
                    className="rounded-2xl border border-slate-200 p-4"
                  >
                    <header className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {request.id} ·{' '}
                          {request.source === 'assistant'
                            ? 'Assistant-assisted'
                            : 'Added by you'}
                        </p>
                        <h4 className="mt-1 font-semibold text-slate-950">
                          {
                            repairItems.find(
                              (item) => item.value === request.item,
                            )?.label
                          }{' '}
                          · {request.name}
                        </h4>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                        To review
                      </span>
                    </header>
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                      {request.details}
                    </p>
                  </article>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">No requests yet.</p>
          )}
        </section>
      </div>
    </DemoFrame>
  )
}
