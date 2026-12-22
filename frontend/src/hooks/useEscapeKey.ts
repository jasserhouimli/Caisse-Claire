import { useEffect, useRef } from 'react'

export function useEscapeKey(onEscape: () => void, enabled = true) {
  const callbackRef = useRef(onEscape)

  useEffect(() => {
    callbackRef.current = onEscape
  })

  useEffect(() => {
    if (!enabled) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        callbackRef.current()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}
