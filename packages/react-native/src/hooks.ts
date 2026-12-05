import { getLumenLocalePair, type LumenLocaleOption, normalizeLumenLocales } from '@santi020k/lumen-core/language'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

import {
  createLumenHookToast,
  getNextLumenThemeScheme,
  type LumenHookSelectionOption,
  type LumenHookToastAction,
  type LumenHookToastDetail,
  type LumenHookToastRecord,
  lumenMaxTimerDelay,
  nextLumenHookToastId,
  normalizeLumenHookSelectionOptions,
  queueLumenHookToast,
  resolveLumenHookToastRemaining,
  updateLumenHookToast
} from './hook-recipes.js'

type LumenHookChangeHandler<Value> = (value: Value) => void

interface LumenControllableOptions<Value> {
  defaultValue: Value
  onChange: LumenHookChangeHandler<Value> | undefined
  value: Value | undefined
}

const useLumenControllableValue = <Value>({
  defaultValue,
  onChange,
  value
}: LumenControllableOptions<Value>): [Value, LumenHookChangeHandler<Value>] => {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const currentValue = value ?? uncontrolledValue

  const setValue = useCallback(
    (nextValue: Value) => {
      if (value === undefined) setUncontrolledValue(nextValue)

      onChange?.(nextValue)
    },
    [onChange, value]
  )

  return [currentValue, setValue]
}

export interface LumenDisclosureOptions {
  defaultOpen?: boolean
  onOpenChange?: LumenHookChangeHandler<boolean>
  open?: boolean
}

export interface LumenDisclosureController {
  close: () => void
  dialogProps: {
    onDismiss: () => void
    visible: boolean
  }
  open: boolean
  setOpen: LumenHookChangeHandler<boolean>
  show: () => void
  toggle: () => void
  visible: boolean
}

/** Controls native modal surfaces without introducing DOM focus or event assumptions. */
export const useDisclosure = ({
  defaultOpen = false,
  onOpenChange,
  open: controlledOpen
}: LumenDisclosureOptions = {}): LumenDisclosureController => {
  const [open, setOpen] = useLumenControllableValue({
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    value: controlledOpen
  })

  const close = useCallback(() => {
    setOpen(false)
  }, [setOpen])

  const show = useCallback(() => {
    setOpen(true)
  }, [setOpen])

  const toggle = useCallback(() => {
    setOpen(!open)
  }, [open, setOpen])

  return useMemo(
    () => ({
      close,
      dialogProps: { onDismiss: close, visible: open },
      open,
      setOpen,
      show,
      toggle,
      visible: open
    }),
    [close, open, setOpen, show, toggle]
  )
}

/** React Native adaptation of the web useDialog state contract. */
export const useDialog = (options: LumenDisclosureOptions = {}): LumenDisclosureController => useDisclosure(options)

export interface LumenTabsHookOptions {
  defaultValue?: string
  onValueChange?: LumenHookChangeHandler<string>
  value?: string
}

export interface LumenTabsHookController {
  isSelected: (value: string) => boolean
  onValueChange: LumenHookChangeHandler<string>
  select: LumenHookChangeHandler<string>
  setValue: LumenHookChangeHandler<string>
  tabsProps: {
    onValueChange: LumenHookChangeHandler<string>
    value: string
  }
  value: string
}

/** Shares controlled tabs state while leaving native tab semantics to LumenTabs. */
export const useTabs = ({
  defaultValue = '',
  onValueChange,
  value: controlledValue
}: LumenTabsHookOptions = {}): LumenTabsHookController => {
  const [value, setValue] = useLumenControllableValue({
    defaultValue,
    onChange: onValueChange,
    value: controlledValue
  })

  const isSelected = useCallback((candidate: string) => candidate === value, [value])

  return useMemo(
    () => ({
      isSelected,
      onValueChange: setValue,
      select: setValue,
      setValue,
      tabsProps: { onValueChange: setValue, value },
      value
    }),
    [isSelected, setValue, value]
  )
}

export type LumenSelectOption<Value extends number | string = string> = LumenHookSelectionOption<Value>

export interface LumenSelectHookOptions<Value extends number | string = string> {
  defaultValue: Value
  onValueChange?: LumenHookChangeHandler<Value>
  options?: readonly (LumenSelectOption<Value> | Value)[]
  value?: Value
}

export interface LumenSelectHookController<Value extends number | string = string> {
  onValueChange: LumenHookChangeHandler<Value>
  options: readonly LumenSelectOption<Value>[]
  pickerProps: {
    onValueChange: LumenHookChangeHandler<Value>
    options: readonly LumenSelectOption<Value>[]
    value: Value
  }
  selectOption: LumenHookChangeHandler<Value>
  selectedOption: LumenSelectOption<Value> | undefined
  setValue: LumenHookChangeHandler<Value>
  value: Value
}

/** React Native adaptation of useSelect for LumenPicker and app-owned native pickers. */
export const useSelect = <Value extends number | string = string>({
  defaultValue,
  onValueChange,
  options = [],
  value: controlledValue
}: LumenSelectHookOptions<Value>): LumenSelectHookController<Value> => {
  const normalizedOptions = useMemo(() => normalizeLumenHookSelectionOptions(options), [options])

  const [value, setValue] = useLumenControllableValue({
    defaultValue,
    onChange: onValueChange,
    value: controlledValue
  })

  const selectedOption = normalizedOptions.find(option => option.value === value)

  return useMemo(
    () => ({
      onValueChange: setValue,
      options: normalizedOptions,
      pickerProps: { onValueChange: setValue, options: normalizedOptions, value },
      selectOption: setValue,
      selectedOption,
      setValue,
      value
    }),
    [normalizedOptions, selectedOption, setValue, value]
  )
}

export interface LumenLanguageToggleOptions {
  defaultValue?: string
  locales?: readonly LumenLocaleOption[]
  onValueChange?: LumenHookChangeHandler<string>
  value?: string
}

export interface LumenLanguageToggleController {
  currentLocale: LumenLocaleOption
  nextLocale: LumenLocaleOption
  selectNext: () => void
  setValue: LumenHookChangeHandler<string>
  value: string
}

/** Portable language state without browser document or localStorage side effects. */
export const useLanguageToggle = ({
  defaultValue,
  locales: localeOptions,
  onValueChange,
  value: controlledValue
}: LumenLanguageToggleOptions = {}): LumenLanguageToggleController => {
  const locales = useMemo(() => normalizeLumenLocales(localeOptions), [localeOptions])
  const defaultPair = getLumenLocalePair(locales, defaultValue)

  const [value, setValue] = useLumenControllableValue({
    defaultValue: defaultPair.current.value,
    onChange: onValueChange,
    value: controlledValue
  })

  const pair = getLumenLocalePair(locales, value)

  const selectNext = useCallback(() => {
    setValue(pair.next.value)
  }, [pair.next.value, setValue])

  return {
    currentLocale: pair.current,
    nextLocale: pair.next,
    selectNext,
    setValue,
    value: pair.current.value
  }
}

export interface LumenThemeToggleOptions {
  defaultScheme?: 'dark' | 'light'
  onSchemeChange?: LumenHookChangeHandler<'dark' | 'light'>
  scheme?: 'dark' | 'light'
}

export interface LumenThemeToggleController {
  providerProps: { scheme: 'dark' | 'light' }
  scheme: 'dark' | 'light'
  setScheme: LumenHookChangeHandler<'dark' | 'light'>
  toggleTheme: () => void
}

/** Native theme controller that can be spread directly onto LumenProvider. */
export const useThemeToggle = ({
  defaultScheme = 'light',
  onSchemeChange,
  scheme: controlledScheme
}: LumenThemeToggleOptions = {}): LumenThemeToggleController => {
  const [scheme, setScheme] = useLumenControllableValue({
    defaultValue: defaultScheme,
    onChange: onSchemeChange,
    value: controlledScheme
  })

  const toggleTheme = useCallback(() => {
    setScheme(getNextLumenThemeScheme(scheme))
  }, [scheme, setScheme])

  return useMemo(
    () => ({
      providerProps: { scheme },
      scheme,
      setScheme,
      toggleTheme
    }),
    [scheme, setScheme, toggleTheme]
  )
}

export type LumenToastAction = LumenHookToastAction
export type LumenToastDetail = LumenHookToastDetail
export type LumenToastRecord = LumenHookToastRecord

export interface LumenToastHookOptions {
  defaultDuration?: number
  maxCount?: number
}

export interface LumenToastHookController {
  clear: () => void
  /** Queues a toast and returns its id. Passing the id of a queued toast updates and reopens it. */
  create: (detail: LumenToastDetail) => string
  dismiss: (id: string) => void
  getToastProps: (toast: LumenToastRecord) => {
    description?: string
    onDismiss: () => void
    title: string
    variant: 'default' | 'destructive' | 'success' | 'warning'
  }
  /** Stops a toast's dismiss timer, for example while it is touched or focused. Repeated calls are ignored. */
  pause: (id: string) => void
  /** Restarts a paused toast's timer with the time it had left. */
  resume: (id: string) => void
  toasts: readonly LumenToastRecord[]
  update: (id: string, detail: Partial<LumenToastDetail>) => void
}

/** A paused toast; `remaining` is unknown while its timer is persistent or still being resolved. */
interface LumenPausedToast {
  remaining: number | undefined
}

/** Owns a native toast queue while LumenToast remains responsible for rendering. */
export const useToast = ({
  defaultDuration = 5000,
  maxCount = 5
}: LumenToastHookOptions = {}): LumenToastHookController => {
  const instanceId = useId().replaceAll(':', '')
  const nextIdRef = useRef(0)
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const timeoutRequestsRef = useRef(new Map<string, symbol>())
  const deadlinesRef = useRef(new Map<string, number>())
  const pausedRef = useRef(new Map<string, LumenPausedToast>())
  const [toasts, setToasts] = useState<LumenToastRecord[]>([])
  // The queue as of the latest change, so a generated id can be checked against ids queued in the same tick.
  const queueRef = useRef<LumenToastRecord[]>([])

  const commit = useCallback((next: LumenToastRecord[]) => {
    queueRef.current = next

    setToasts(next)
  }, [])

  const clearTimer = useCallback((id: string) => {
    const timer = timersRef.current.get(id)

    if (timer) clearTimeout(timer)

    timersRef.current.delete(id)

    timeoutRequestsRef.current.delete(id)

    deadlinesRef.current.delete(id)
  }, [])

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id)

      pausedRef.current.delete(id)

      commit(queueRef.current.filter(toast => toast.id !== id))
    },
    [clearTimer, commit]
  )

  const runTimer = useCallback(
    (id: string, duration: number) => {
      const delay = Math.min(duration, lumenMaxTimerDelay)

      deadlinesRef.current.set(id, Date.now() + delay)

      timersRef.current.set(
        id,
        setTimeout(() => {
          dismiss(id)
        }, delay)
      )
    },
    [dismiss]
  )

  const scheduleDismiss = useCallback(
    (id: string, duration: number | undefined) => {
      const resolvedDuration = duration ?? defaultDuration

      clearTimer(id)

      // A paused toast stays paused; the new timer starts when it resumes.
      if (pausedRef.current.has(id)) pausedRef.current.set(id, { remaining: undefined })

      if (!Number.isFinite(resolvedDuration) || resolvedDuration <= 0) return

      const request = Symbol(id)

      timeoutRequestsRef.current.set(id, request)

      const startTimer = (recommendedDuration: number) => {
        if (timeoutRequestsRef.current.get(id) !== request) return

        const accessibleDuration =
          Number.isSafeInteger(recommendedDuration) && recommendedDuration <= lumenMaxTimerDelay
            ? Math.max(resolvedDuration, recommendedDuration)
            : resolvedDuration

        if (pausedRef.current.has(id)) pausedRef.current.set(id, { remaining: accessibleDuration })
        else runTimer(id, accessibleDuration)
      }

      if (Platform.OS === 'android') {
        AccessibilityInfo.getRecommendedTimeoutMillis(resolvedDuration)
          .then(startTimer)
          .catch(() => {
            startTimer(resolvedDuration)
          })
      } else {
        startTimer(resolvedDuration)
      }
    },
    [clearTimer, defaultDuration, runTimer]
  )

  const create = useCallback(
    (detail: LumenToastDetail): string => {
      let id = detail.id

      if (id === undefined) {
        const generated = nextLumenHookToastId(`lumen-native-toast-${instanceId}`, nextIdRef.current, queueRef.current)

        nextIdRef.current = generated.counter

        id = generated.id
      }

      commit(queueLumenHookToast(queueRef.current, createLumenHookToast(id, detail), maxCount))

      scheduleDismiss(id, detail.duration)

      return id
    },
    [commit, instanceId, maxCount, scheduleDismiss]
  )

  const update = useCallback(
    (id: string, detail: Partial<LumenToastDetail>) => {
      commit(queueRef.current.map(toast => (toast.id === id ? updateLumenHookToast(toast, detail) : toast)))

      if (detail.duration !== undefined) scheduleDismiss(id, detail.duration)
    },
    [commit, scheduleDismiss]
  )

  const pause = useCallback((id: string) => {
    // Only a queued toast can pause, so an early pause can't hold a toast created later with that id.
    if (pausedRef.current.has(id) || !queueRef.current.some(toast => toast.id === id)) return

    const timer = timersRef.current.get(id)
    const deadline = deadlinesRef.current.get(id)
    let remaining: number | undefined

    if (timer !== undefined && deadline !== undefined) {
      clearTimeout(timer)

      timersRef.current.delete(id)

      deadlinesRef.current.delete(id)

      remaining = resolveLumenHookToastRemaining(deadline, Date.now())
    }

    pausedRef.current.set(id, { remaining })
  }, [])

  const resume = useCallback(
    (id: string) => {
      const paused = pausedRef.current.get(id)

      if (!paused) return

      pausedRef.current.delete(id)

      // A timer that was still being resolved starts by itself once it resolves.
      if (paused.remaining !== undefined && timeoutRequestsRef.current.has(id)) runTimer(id, paused.remaining)
    },
    [runTimer]
  )

  const clear = useCallback(() => {
    for (const id of timeoutRequestsRef.current.keys()) clearTimer(id)

    pausedRef.current.clear()

    commit([])
  }, [clearTimer, commit])

  useEffect(
    () => () => {
      for (const timer of timersRef.current.values()) clearTimeout(timer)

      timersRef.current.clear()

      timeoutRequestsRef.current.clear()

      deadlinesRef.current.clear()

      pausedRef.current.clear()
    },
    []
  )

  useEffect(() => {
    const activeIds = new Set(toasts.map(toast => toast.id))

    for (const id of timeoutRequestsRef.current.keys()) {
      if (!activeIds.has(id)) clearTimer(id)
    }

    for (const id of pausedRef.current.keys()) {
      if (!activeIds.has(id)) pausedRef.current.delete(id)
    }
  }, [clearTimer, toasts])

  const getToastProps = useCallback(
    (toast: LumenToastRecord) => ({
      ...(toast.description === undefined ? {} : { description: toast.description }),
      onDismiss: () => {
        dismiss(toast.id)
      },
      title: toast.title,
      variant: toast.variant ?? 'default'
    }),
    [dismiss]
  )

  return useMemo(
    () => ({
      clear,
      create,
      dismiss,
      getToastProps,
      pause,
      resume,
      toasts,
      update
    }),
    [clear, create, dismiss, getToastProps, pause, resume, toasts, update]
  )
}
