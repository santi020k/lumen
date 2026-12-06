# Lu pose stills

`lu-thinking.webp` is Lu's thinking frame zero, cut from the canonical atlas in
`packages/lumen/mascot/lu-sprites.webp` (row 1, column 0, 320 × 352). The docs site uses it on the
404 page and in the empty docs search state. Cut it again whenever the atlas changes:

```js
await sharp('packages/lumen/mascot/lu-sprites.webp')
  .extract({ left: 0, top: 352, width: 320, height: 352 })
  .webp({ quality: 90, alphaQuality: 100, effort: 6 })
  .toFile('apps/docs/src/assets/lu/lu-thinking.webp')
```

Placement rules live in the [Lu section of the brand guidelines](../../../../../docs/brand-guidelines.md#lu-mascot).
