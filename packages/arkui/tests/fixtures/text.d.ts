/** Vite returns the content of a file imported with `?raw`. */
declare module '*.txt?raw' {
  const text: string
  export default text
}
