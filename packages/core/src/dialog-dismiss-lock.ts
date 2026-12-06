// Kept apart from the DialogForm controller so Dialog, AlertDialog, Drawer and Sheet can honor the
// lock without loading form validation, error summaries and pending-button code.

/**
 * Present on a dialog surface while dismissal is locked. Dialog, AlertDialog, Drawer and Sheet
 * ignore Escape, outside presses and their close controls until it is removed.
 */
export const lumenDialogDismissLockAttribute = 'data-dismiss-locked'

/** Whether a dialog surface currently refuses dismissal. */
export const isLumenDialogDismissLocked = (surface: Element | null | undefined): boolean =>
  surface?.hasAttribute(lumenDialogDismissLockAttribute) === true

/** Locks or releases a dialog surface's dismissal. Adapters set it while a DialogForm submits. */
export const setLumenDialogDismissLock = (surface: Element | null | undefined, locked: boolean): void => {
  surface?.toggleAttribute(lumenDialogDismissLockAttribute, locked)
}
