// Tauri needs window icons even with bundling disabled. Replace either file with your own art.
import { mkdir, writeFile } from 'node:fs/promises'

// Original 128 × 128 RGBA notebook icon, embedded so the starter needs no image dependencies.
const notebook = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAD7ElEQVR42u3bMW7bMBTGcR1BR9ARfAQvBTpm7NRqC3KAjAE09QBdutUHyOAxyKQhWxcvXbwUFRKggF1EKDp2YPVqOlCMWJFl+ZGi/gQ+ZEiaSO/9JJG0GkUMBoPBYJxufHjzY1olqzKvklcpqxjyLKWtzdzWajrkhsdVUnsyNPe4zG0t4yE0Pqkyo2kni9Q2ofHEHwj2eUVT3CRz2fhJlQVNcB7pwUS7+Skzee9WEKlm8ym6n0lP3XwmegOYIHLlk5Tmk7TP2T4TvmFODCd9AGCpN+AlIps8JDtme5cChpGEJR9LQ65+7gJc/dwFWr7MQcHCTMymD5tDrwLgNa5aTPauc3x8vawNACcHd3V+b+5u1mb9UBrz9/dTvnwqn6X+PZUcAWD3d8m5yTnKubqqc5u3d1UP6OKsMLfXq70NCAlAPXLOcu4OEEy92fmTAhTLx8ZChQpAIufuAEHmzfO/6cofA4DtncCbeYD9jwlqz/w2BQodgER5TpA3AVD72FcmQwDYRGqh+TGxFyuA3dn+mAFILbxYCaiur1sWZwwAJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAN4POlMb++b74CYGQApOl/fm6+L1/3IQBAgADqzd9mHwIABAbgpeY3IQBAQACamr8PAQACAdCm+S8hAEAAAA5p/i4CAAQA4NDmd/x3APAVgFIAAAAAAAAAAAAAAAAAAAAAAAAAAEB3AMVyZT5efjPv335VjfxN+dsAcAzARfPrCADgGICr5m8DAO4AAGAOAABWAQAAAAAAAAAAAAAAAAAAAAAAAAAAYLAbQV03egAQ0FZwl61eAAT2YRAAuAMAgDkAAFgFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOpZP5QAsJFa+AKg1DqIu5s1AGykFooAyiYAudaBXJ3fA8BGaqEIIG8CMNe8Fd1er0YPQGqgWXPpcROATPNgLs4KUywfRwtAzl1qoAwgawIwVT6Y/wVouhOECkDO2UHzJdOoaTg4oKc5gUyGdlcHIQGQc5NzVH7mt1sBuJoHEE+e/zUAKYUKNmkbADGFCjZx1GZUPzijWMFlFrUd1Q8nFCy4JNEhg7vASK9+7gJc/c52Bonyzl9LBAuKONgsomNH9Usmmh8Tk/4+9pXeRX0MNocC3fQBAc1naciSjzsBV343BEwM/Zrw6TR/Z3XAEtGDpV5vs302i0a2ydMjgoQJou5Er/P2LhBovAaE2E4Ueb2sh9e4bC3jaKjDvm2c2ZPJWUHsncnntkbZq2/vMhgMBoNx3PgHfBWljKhp/8oAAAAASUVORK5CYII=',
  'base64'
)

// A one-image ICO can store the same PNG behind a six-byte header and a 16-byte directory entry.
const directory = Buffer.from([0, 0, 1, 0, 1, 0, 128, 128, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0])
directory.writeUInt32LE(notebook.length, 14)

const icons = new URL('./icons/', import.meta.url)
await mkdir(icons, { recursive: true })

const createIcon = async (name, data) => {
  try {
    await writeFile(new URL(name, icons), data, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
}

await createIcon('icon.png', notebook)
await createIcon('icon.ico', Buffer.concat([directory, notebook]))
