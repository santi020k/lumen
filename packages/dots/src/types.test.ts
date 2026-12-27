import type {
  DotScrollFrame as CoreScrollFrame,
  DotComposition,
  DotCompositionInput,
  DotProject
} from '@santi020k/lumen-core/dot-studio'
import { describe, expectTypeOf, it } from 'vitest'
import type {
  DotScrollFrame,
  DotSequenceFrame,
  DotsConfig,
  DotsKeyframe,
  DotsPlayback,
  DotsProject,
  DotsScene
} from './types.js'

// The published declarations repeat the core model so they need no core package. These checks run
// with the package type check and fail when the two drift apart.
describe('public types', () => {
  it('match the core scene model', () => {
    expectTypeOf<DotsScene>().toEqualTypeOf<DotCompositionInput>()
    expectTypeOf<DotsKeyframe>().toEqualTypeOf<DotComposition['keyframes'][number]>()
    expectTypeOf<DotsPlayback>().toEqualTypeOf<DotProject['playback']>()
  })

  it('match the core scroll frame', () => {
    expectTypeOf<DotScrollFrame>().toEqualTypeOf<CoreScrollFrame>()
    // A sequence frame can go wherever a scroll frame goes.
    expectTypeOf<DotSequenceFrame>().toExtend<CoreScrollFrame>()
  })

  it('accept a normalized core project', () => {
    expectTypeOf<DotProject>().toExtend<DotsProject>()
    expectTypeOf<DotProject>().toExtend<DotsConfig>()
  })
})
