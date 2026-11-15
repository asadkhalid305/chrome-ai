import { useEffect, useEffectEvent } from 'react'

// UI cancellation only; request ownership and abort behavior stay in each feature.
export function useEscapeAction(enabled: boolean, action: () => void) {
  const onEscape = useEffectEvent(action)
  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
