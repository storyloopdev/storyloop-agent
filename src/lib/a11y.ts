type KeyHandler = (event: KeyboardEvent) => void

interface KeyBindingOptions {
  keys: string[]
  handler: KeyHandler
}

export function registerKeyBindings(bindings: KeyBindingOptions[]): () => void {
  function onKeyDown(event: KeyboardEvent) {
    const key = event.key.toLowerCase()

    bindings.forEach(({ keys, handler }) => {
      const normalized = keys.map((candidate) => candidate.toLowerCase())
      if (normalized.includes(key)) {
        handler(event)
      }
    })
  }

  window.addEventListener('keydown', onKeyDown)

  return () => {
    window.removeEventListener('keydown', onKeyDown)
  }
}

