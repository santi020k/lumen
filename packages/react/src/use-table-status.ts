import { useState, useSyncExternalStore } from 'react'

const serverReady = () => true

// Keep the first announcement out of the client mount without rerendering every
// table cell when the region becomes ready. SSR and hydration keep their text.
export const TableStatusText = ({ text }: { text: string }) => {
  const [store] = useState(() => {
    let ready = false

    return {
      read: () => ready,
      subscribe: (notify: () => void) => {
        if (!ready) {
          ready = true
          notify()
        }
        return () => undefined
      }
    }
  })

  return useSyncExternalStore(store.subscribe, store.read, serverReady) ? text : null
}
