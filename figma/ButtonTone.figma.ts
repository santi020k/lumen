// url=https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9/Lumen-UI-Library?node-id=748-375
// source=packages/astro/components/Button.astro
// component=Button
import figma from 'figma'

const instance = figma.selectedInstance
const tone = instance.getEnum('Tone', {
  Default: '',
  Danger: 'danger',
  Success: 'success'
})
const button = instance.findConnectedInstance('lumen-astro-button')

if (button.type !== 'INSTANCE') throw new Error('Button / Tone requires its connected canonical Button instance.')

// The presentation and nested component both map to Button. Forward its properties
// so the wrapper adds tone without nesting another Button or rewriting a snippet.
const label = button.getString('Label')
const variant = button.getEnum('Variant', {
  Default: 'default',
  Destructive: 'destructive',
  Ghost: 'ghost',
  Link: 'link',
  Outline: 'outline',
  Secondary: 'secondary'
})
const size = button.getEnum('Size', {
  Default: 'default',
  Icon: 'icon',
  Lg: 'lg',
  Sm: 'sm'
})
const loading = button.getBoolean('Loading')
const disabled = button.getBoolean('Disabled')
const icon = button.getInstanceSwap('Icon')
const iconCode = icon?.type === 'INSTANCE' ? icon.executeTemplate().example : undefined

export default {
  example: figma.code`
    <Button
      variant="${variant}"
      ${tone ? figma.code`tone="${tone}"` : ''}
      size="${size}"
      ${loading ? 'loading' : ''}
      ${disabled ? 'disabled' : ''}
    >
      ${iconCode}${label}
    </Button>
  `,
  id: 'lumen-astro-button-tone',
  imports: ['import { Button } from "@santi020k/lumen-astro"'],
  metadata: { nestable: true }
}
