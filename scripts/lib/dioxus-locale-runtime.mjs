// Locale data is generated with this exact Intl implementation, independently of app engines.
export const dioxusLocaleRuntime = 'Node 24.21.0, ICU 78.3'

export const requireDioxusLocaleRuntime = () => {
  if (process.versions.node !== '24.21.0' || process.versions.icu !== '78.3') {
    throw new Error(
      `Dioxus locale generation requires ${dioxusLocaleRuntime}; received Node ${process.versions.node}, ICU ${process.versions.icu}.`
    )
  }
}
