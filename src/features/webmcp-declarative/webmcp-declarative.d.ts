// Minimal local declarations for the WebMCP Declarative API (origin trial from
// Chrome 149). The installed DOM typings (`@types/dom-chromium-ai`) cover the
// built-in model APIs but not WebMCP, so we declare only the members this
// lesson touches. Verified against
// https://developer.chrome.com/docs/ai/webmcp/declarative-api on 2026-11-15.
export {}

declare global {
  interface SubmitEvent {
    // True when an AI agent (not a person) invoked the form as a WebMCP tool.
    readonly agentInvoked?: boolean
    // Hand the browser a promise whose resolved value is serialized back to the
    // agent as the tool's output. Requires calling preventDefault() first.
    respondWith?(result: Promise<unknown>): void
  }

  // Fired on document.modelContext in Chrome 156+, on window in older trials.
  interface ToolEvent extends Event {
    readonly toolName: string
  }

  interface WebmcpModelContext extends EventTarget {}

  interface WindowEventMap {
    toolactivated: ToolEvent
    toolcancel: ToolEvent
  }
}

// The Declarative API is driven by HTML attributes on the form and its fields.
// React forwards these lowercase custom attributes to the DOM as-is; we add them
// to the shared attribute interface so JSX stays type-checked.
declare module 'react' {
  interface HTMLAttributes<T> {
    toolname?: string
    tooldescription?: string
    toolparamdescription?: string
    // Presence-based boolean attribute, like `required`: pass '' to set it,
    // `undefined` to omit it. React drops the attribute entirely when the
    // value is `undefined`, matching how the browser expects a bare flag.
    toolautosubmit?: string
  }
}
