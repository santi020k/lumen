import { eslint } from '@santi020k/pawl'

// ESLint runs the Pawl packs Biome can't cover. Change rules in pawl.config.ts, not here.
export default eslint({ root: import.meta.dirname })
