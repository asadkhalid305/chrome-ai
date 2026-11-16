import { useEffect, useState } from 'react'
import {
  webmcpDeclarativeApi,
  type WebmcpDeclarativeAdapter,
} from './webmcp-declarative-api'

export function useWebmcpDeclarative(
  toolName: string,
  adapter: WebmcpDeclarativeAdapter = webmcpDeclarativeApi,
) {
  const [support, setSupport] = useState<
    'checking' | 'supported' | 'unavailable'
  >('checking')
  const [activity, setActivity] = useState<
    'idle' | 'activated' | 'success' | 'canceled' | 'error'
  >('idle')
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setSupport(adapter.isSupported() ? 'supported' : 'unavailable')
    // Events may include other tools on the page; only this form owns this UI.
    return adapter.subscribeToolEvents({
      onActivated(name) {
        if (name !== toolName) return
        setError(null)
        setOutput('')
        setActivity('activated')
      },
      onCancel(name) {
        if (name !== toolName) return
        setError(null)
        setOutput('')
        setActivity('canceled')
      },
    })
  }, [adapter, toolName])
  function reportSuccess(message: string) {
    setOutput(message)
    setError(null)
    setActivity('success')
  }
  function reportError(message: string) {
    setError(message)
    setOutput('')
    setActivity('error')
  }
  function reset() {
    setActivity('idle')
    setOutput('')
    setError(null)
  }
  return { support, activity, output, error, reportSuccess, reportError, reset }
}
