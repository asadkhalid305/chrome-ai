export interface ToolEventHandlers {
  onActivated: (toolName: string) => void
  onCancel: (toolName: string) => void
}
export interface WebmcpDeclarativeAdapter {
  isSupported: () => boolean
  subscribeToolEvents: (handlers: ToolEventHandlers) => () => void
}

// There is no dedicated declarative capability probe. This is only a hint;
// native tool discovery remains authoritative and the human form always works.
function isSupported(): boolean {
  return (
    typeof SubmitEvent !== 'undefined' && 'respondWith' in SubmitEvent.prototype
  )
}
function subscribeToolEvents(handlers: ToolEventHandlers): () => void {
  // Chrome 156 moves these events to document.modelContext. Older trial builds
  // dispatched them on window. Capture the same target for cleanup.
  const target: EventTarget =
    typeof document.modelContext?.addEventListener === 'function'
      ? document.modelContext
      : window
  const onActivated = (event: Event) =>
    handlers.onActivated((event as ToolEvent).toolName)
  const onCancel = (event: Event) =>
    handlers.onCancel((event as ToolEvent).toolName)
  target.addEventListener('toolactivated', onActivated)
  target.addEventListener('toolcancel', onCancel)
  return () => {
    target.removeEventListener('toolactivated', onActivated)
    target.removeEventListener('toolcancel', onCancel)
  }
}
export const webmcpDeclarativeApi: WebmcpDeclarativeAdapter = {
  isSupported,
  subscribeToolEvents,
}
