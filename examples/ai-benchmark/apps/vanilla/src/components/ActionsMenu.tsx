import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { MoreIcon } from './icons'

export interface MenuAction {
  id: string
  label: string
  icon?: ReactNode
  tone?: 'danger'
  onSelect: () => void
}

interface ActionsMenuProps {
  /** Accessible name for the trigger button, e.g. "Actions for Billing API". */
  label: string
  actions: MenuAction[]
}

export function ActionsMenu({ label, actions }: ActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [placeAbove, setPlaceAbove] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()
  const buttonId = useId()

  useLayoutEffect(() => {
    if (!open) return
    const button = buttonRef.current
    const menu = menuRef.current
    if (!button || !menu) return
    const buttonRect = button.getBoundingClientRect()
    const spaceBelow = window.innerHeight - buttonRect.bottom
    setPlaceAbove(spaceBelow < menu.offsetHeight + 16 && buttonRect.top > menu.offsetHeight + 16)
  }, [open])

  useEffect(() => {
    if (open) itemRefs.current[activeIndex]?.focus()
  }, [open, activeIndex])

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && wrapperRef.current?.contains(event.target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  function openAt(index: number) {
    setActiveIndex(index)
    setOpen(true)
  }

  function closeAndFocusButton() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  function select(action: MenuAction) {
    closeAndFocusButton()
    action.onSelect()
  }

  function handleButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openAt(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAt(actions.length - 1)
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const count = actions.length
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => (index + 1) % count)
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => (index - 1 + count) % count)
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(count - 1)
        break
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        closeAndFocusButton()
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        if (event.key.length === 1 && /\S/.test(event.key)) {
          const char = event.key.toLowerCase()
          for (let step = 1; step <= count; step++) {
            const index = (activeIndex + step) % count
            if (actions[index]?.label.toLowerCase().startsWith(char)) {
              setActiveIndex(index)
              break
            }
          }
        }
    }
  }

  return (
    <div className="menu-wrapper" ref={wrapperRef}>
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className="icon-button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openAt(0))}
        onKeyDown={handleButtonKeyDown}
      >
        <MoreIcon />
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-labelledby={buttonId}
          className={`menu${placeAbove ? ' menu--above' : ''}`}
          onKeyDown={handleMenuKeyDown}
        >
          {actions.map((action, index) => (
            <button
              key={action.id}
              ref={(node) => {
                itemRefs.current[index] = node
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={`menu-item${action.tone === 'danger' ? ' menu-item--danger' : ''}`}
              onClick={() => select(action)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
