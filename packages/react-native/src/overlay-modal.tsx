import type { ReactElement } from 'react'
import { Modal, type ModalProps } from 'react-native'

import { LumenToolbarContext } from './toolbar-context.js'

/**
 * React Native's `Modal` for Lumen overlays. A toolbar around the trigger doesn't reach the overlay, so the
 * buttons and separators inside keep their normal size. Internal to the package.
 */
export const LumenOverlayModal = ({ children, ...props }: ModalProps): ReactElement => (
  <Modal {...props}>
    <LumenToolbarContext value={null}>{children}</LumenToolbarContext>
  </Modal>
)
