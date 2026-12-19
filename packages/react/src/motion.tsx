'use client'

import { MotionConfig, type MotionProps, motion, useReducedMotion } from 'motion/react'
import type { ComponentProps, ComponentType } from 'react'

import { Button, Card, Stack } from './components.js'

/*
 * Motion 15 types `motion.create` with a `MotionProps` declaration that its packages don't export, so
 * emitted declarations couldn't name it. These aliases restate Motion's component props with the
 * exported `MotionProps`.
 */
type MotionComponentProps<Props> = { [K in Exclude<keyof Props, keyof MotionProps>]?: Props[K] } & MotionProps

type MotionComponent<Props> = ComponentType<
  Omit<MotionComponentProps<Props>, 'children'> & {
    children?: 'children' extends keyof Props
      ? Props['children'] | MotionComponentProps<Props>['children']
      : MotionComponentProps<Props>['children']
  }
>

const AnimatedButton: MotionComponent<ComponentProps<typeof Button>> = motion.create(Button)
/** Optional entry point: import only when the application has installed Motion. */
const AnimatedCard: MotionComponent<ComponentProps<typeof Card>> = motion.create(Card)
const AnimatedStack: MotionComponent<ComponentProps<typeof Stack>> = motion.create(Stack)

export const MotionCard = (props: ComponentProps<typeof AnimatedCard>) => <AnimatedCard {...props} />
export const MotionStack = (props: ComponentProps<typeof AnimatedStack>) => <AnimatedStack {...props} />

export const LumenMotionConfig = ({
  children,
  ...props
}: Omit<ComponentProps<typeof MotionConfig>, 'reducedMotion'>) => (
  <MotionConfig {...props} reducedMotion="user">
    {children}
  </MotionConfig>
)

/** Keeps native button semantics and turns transform gestures off for reduced motion. */
export const MotionButton = ({ whileHover, whileTap, ...props }: ComponentProps<typeof AnimatedButton>) => {
  const reduced = useReducedMotion()

  const gestures = reduced
    ? {}
    : {
        ...(whileHover === undefined ? {} : { whileHover }),
        ...(whileTap === undefined ? {} : { whileTap })
      }

  return <AnimatedButton {...props} {...gestures} />
}
