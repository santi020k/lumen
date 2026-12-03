// Metro resolves bundled images to numeric asset references, the shape React Native image sources accept.
declare module '*.png' {
  const asset: number

  export default asset
}
