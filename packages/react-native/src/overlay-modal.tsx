import type { ReactElement } from 'react'
import { Modal, type ModalProps } from 'react-native'

import { LumenFieldScopeReset } from './field-layout.js'
import { LumenToolbarContext } from './toolbar-context.js'

/**
 * React Native's `Modal` for Lumen overlays. A toolbar around the trigger doesn't reach the overlay, so the
 * buttons and separators inside keep their normal size, and neither does the field that opened it. Internal to
 * the package.
 */
export const LumenOverlayModal = ({ children, ...props }: ModalProps): ReactElement => (
  <Modal {...props}>
    <LumenToolbarContext value={null}>
      <LumenFieldScopeReset>{children}</LumenFieldScopeReset>
    </LumenToolbarContext>
  </Modal>
)
