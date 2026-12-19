const lumenExtension = 'com.santi020k.lumen'

// Lengths a fluid token may grow with: viewport and container inline units, plus fixed offsets.
const preferredPattern = /^\d+(?:\.\d+)?(?:rem|px|vw|svw|cqi)(?: [+-] \d+(?:\.\d+)?(?:rem|px|vw|svw|cqi))*$/u

/** The Lumen fluid extension of a token, or undefined when the token has a fixed value. */
export const fluidExtension = token => token?.$extensions?.[lumenExtension]?.fluid

/** Checks the preferred term of a fluid clamp() so token text can't inject other CSS. */
export const assertFluidPreferred = (value, path) => {
  if (typeof value !== 'string' || value.length > 64 || !preferredPattern.test(value)) {
    throw new Error(`Invalid fluid preferred value at ${path}.`)
  }

  return value
}
