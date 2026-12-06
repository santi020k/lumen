import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Icon } from './Icon'
import './ActionsMenu.css'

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
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const buttonId = useId()
  const menuId = useId()
  const count = actions.length

  useEffect(() => {
    if (open) itemRefs.current[activeIndex]?.focus()
  }, [open, activeIndex])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && wrapperRef.current?.contains(event.target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  const openAt = (index: number) => {
    setActiveIndex(index)
    setOpen(true)
  }

  const closeAndFocusTrigger = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openAt(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      openAt(count - 1)
    }
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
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
        closeAndFocusTrigger()
        break
      case 'Tab':
        setOpen(false)
        break
      default: {
        if (event.key.length === 1 && /\S/.test(event.key)) {
          const char = event.key.toLowerCase()
          const match = actions.findIndex((action) => action.label.toLowerCase().startsWith(char))
          if (match >= 0) setActiveIndex(match)
        }
      }
    }
  }

  const select = (action: MenuAction) => {
    // Return focus to the trigger first so any dialog opened by the action
    // records the trigger as its return-focus target.
    closeAndFocusTrigger()
    action.onSelect()
  }

  return (
    <div className="menu" ref={wrapperRef}>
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
        onKeyDown={handleTriggerKeyDown}
      >
        <Icon name="more" />
      </button>
      {open ? (
        <div id={menuId} role="menu" aria-labelledby={buttonId} className="menu__list" onKeyDown={handleMenuKeyDown}>
          {actions.map((action, index) => (
            <button
              key={action.id}
              ref={(element) => {
                itemRefs.current[index] = element
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={`menu__item${action.tone === 'danger' ? ' menu__item--danger' : ''}`}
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
