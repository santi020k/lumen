import type { LumenWorldMapSelectDetail } from '@santi020k/lumen-core'
import { initLumenWorldMapZoom } from '@santi020k/lumen-core/world-map-zoom'

interface WorldMapBinding {
  abort: AbortController
  group: SVGGElement
  select: HTMLSelectElement | null
}

const boundWorldMaps = new WeakMap<HTMLElement, WorldMapBinding>()
// Counts selections per map across its bindings, so a newer one, even from a rebind, takes over.
const worldMapSelections = new WeakMap<HTMLElement, number>()

const findCountryPath = (group: SVGGElement, countryId: string): SVGPathElement | null =>
  [...group.querySelectorAll<SVGPathElement>('[data-ui-world-map-country]')].find(
    path => path.dataset.uiWorldMapCountry === countryId
  ) ?? null

const isCountryPath = (path: Element | null): path is SVGPathElement =>
  path?.namespaceURI === 'http://www.w3.org/2000/svg' && path.localName === 'path'

const closestCountryPath = (group: SVGGElement, target: EventTarget | null): SVGPathElement | null => {
  try {
    // Native brand checks also accept adopted nodes whose prototypes retain their source realm.
    const path: Element | null = Element.prototype.closest.call(target, '[data-ui-world-map-country]')

    return isCountryPath(path) && group.contains(path) ? path : null
  } catch {
    return null
  }
}

const readSelectDetail = (path: SVGPathElement): LumenWorldMapSelectDetail => ({
  countryId: path.dataset.uiWorldMapCountry ?? '',
  highlighted: path.classList.contains('ui-world-map__country--highlighted'),
  label: path.dataset.label ?? ''
})

const matchesBinding = (
  binding: WorldMapBinding | undefined,
  group: SVGGElement | null,
  select: HTMLSelectElement | null
): boolean => {
  if (!binding) return false

  return binding.group === group && binding.select === select
}

const isWorldMapRoot = (scope: ParentNode): scope is HTMLElement =>
  'namespaceURI' in scope &&
  scope.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
  Element.prototype.matches.call(scope, '[data-ui-world-map]')

const createWorldMapAbort = (root: HTMLElement): AbortController => {
  const AbortConstructor = root.ownerDocument.defaultView?.AbortController ?? AbortController

  return new AbortConstructor()
}

/**
 * The country's shape in the map's current shapes, which a rebind may have replaced, marked selected.
 * Null when the rebound map shows another choice in its picker or shapes: the new binding owns it.
 */
const keptCountryPath = (root: HTMLElement, countryId: string): SVGPathElement | null => {
  const group = root.querySelector<SVGGElement>('.ui-world-map__countries')
  const select = root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')
  const path = group ? findCountryPath(group, countryId) : null

  if (!group || !path || (select && select.value !== countryId)) return null

  for (const selected of group.querySelectorAll('.ui-world-map__country--selected')) if (selected !== path) return null

  path.classList.add('ui-world-map__country--selected')

  return path
}

/** Whether the map's current picker or shapes show a chosen country. */
const showsChoice = (root: HTMLElement): boolean =>
  Boolean(root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')?.value) ||
  root.querySelector('.ui-world-map__countries .ui-world-map__country--selected') !== null

const updateSelectionOutline = (root: HTMLElement, path: SVGPathElement | null): void => {
  root.querySelector('.ui-world-map__selection')?.setAttribute('d', path?.getAttribute('d') ?? '')
}

export const initWorldMapControllers = (scope: ParentNode): void => {
  const roots = [...scope.querySelectorAll<HTMLElement>('[data-ui-world-map]')]

  if (isWorldMapRoot(scope)) roots.unshift(scope)

  for (const root of roots) {
    const group = root.querySelector<SVGGElement>('.ui-world-map__countries')
    const select = root.querySelector<HTMLSelectElement>('[data-ui-world-map-select]')
    const previousBinding = boundWorldMaps.get(root)

    if (select) select.disabled = root.dataset.interactive === 'false'

    if (matchesBinding(previousBinding, group, select)) continue

    previousBinding?.abort.abort()

    boundWorldMaps.delete(root)

    if (!group) continue

    const abort = createWorldMapAbort(root)
    const { signal } = abort

    initLumenWorldMapZoom(root, signal)

    boundWorldMaps.set(root, { abort, group, select })

    const showLabel = (path: SVGPathElement | null): void => {
      const inspection = root.querySelector<HTMLElement>('[data-ui-world-map-inspection]')

      if (inspection) {
        inspection.textContent = path?.dataset.label ?? ''

        inspection.hidden = !path
      }
    }

    const currentSelection = (): SVGPathElement | null =>
      group.querySelector<SVGPathElement>('.ui-world-map__country--selected')

    const selectCountry = (countryId: string): void => {
      const previous = currentSelection()
      const next = countryId ? findCountryPath(group, countryId) : null

      if (previous === next) return

      const selection = (worldMapSelections.get(root) ?? 0) + 1

      worldMapSelections.set(root, selection)

      previous?.classList.remove('ui-world-map__country--selected')

      next?.classList.add('ui-world-map__country--selected')

      let path = next

      if (select && select.value !== (next ? countryId : '')) {
        select.value = next ? countryId : ''
        const EventConstructor = root.ownerDocument.defaultView?.Event ?? Event
        select.dispatchEvent(new EventConstructor('change'))

        // A selection that a change listener starts, here or after rebinding the map, owns the outline,
        // label and event. A rebind that keeps this country leaves this selection to finish.
        if (selection !== worldMapSelections.get(root)) return

        // A listener may render another choice, with or without rebinding the map or replacing its
        // shapes. Finish only if the map still shows this choice, and with this country's current shape.
        path = next ? keptCountryPath(root, countryId) : null

        if (next ? !path : showsChoice(root)) {
          // Draw the choice the map shows; whoever chose it owns its event.
          const shown = root.querySelector<SVGPathElement>('.ui-world-map__countries .ui-world-map__country--selected')

          updateSelectionOutline(root, shown)

          showLabel(shown)

          return
        }
      }

      updateSelectionOutline(root, path)

      showLabel(path)

      if (path) {
        const EventConstructor = root.ownerDocument.defaultView?.CustomEvent ?? CustomEvent

        root.dispatchEvent(
          new EventConstructor<LumenWorldMapSelectDetail>('ui:world-map-select', {
            bubbles: true,
            detail: readSelectDetail(path)
          })
        )
      }
    }

    group.addEventListener(
      'mouseover',
      event => {
        const path = closestCountryPath(group, event.target)

        if (path) showLabel(path)
      },
      { signal }
    )

    group.addEventListener(
      'mouseleave',
      () => {
        showLabel(currentSelection())
      },
      { signal }
    )

    group.addEventListener(
      'click',
      event => {
        if (root.dataset.interactive === 'false') return

        const path = closestCountryPath(group, event.target)

        if (path?.dataset.uiWorldMapCountry) selectCountry(path.dataset.uiWorldMapCountry)
      },
      { signal }
    )

    if (select) {
      select.addEventListener(
        'change',
        () => {
          if (root.dataset.interactive === 'false') return

          selectCountry(select.value)
        },
        { signal }
      )
    }

    // A rebind can land while a selection is under way, so draw the current outline as well.
    updateSelectionOutline(root, currentSelection())

    showLabel(currentSelection())
  }
}
