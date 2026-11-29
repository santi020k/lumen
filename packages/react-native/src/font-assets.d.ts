// Metro resolves bundled font files to numeric asset references, the shape `expo-font` accepts.
declare module '*.ttf' {
  const asset: number

  export default asset
}
