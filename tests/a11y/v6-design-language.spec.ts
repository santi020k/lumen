import { expect, type Locator, test } from '@playwright/test'

import { openPreview } from './open-preview.js'

// Reduced motion shortens every transition to 1ms instead of removing it, and the initial
// transition-property is all, so a scope change still animates colors for a frame. Read computed
// values only after the element and its pseudo-elements settle.
const settleTransitions = async (locator: Locator): Promise<void> => {
  await locator.evaluate(async element => {
    await Promise.allSettled(element.getAnimations({ subtree: true }).map(animation => animation.finished))
  })
}

test('reduced motion keeps primary actions and interactive cards stationary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'button')
  const action = page.locator('.component-doc-preview').getByRole('button', { name: 'Default', exact: true })
  await action.evaluate(element => {
    element.setAttribute('data-lumen-preset', 'aura')
  })
  await action.hover()
  await expect(action).toHaveCSS('transform', 'none')
  await page.mouse.down()
  await expect(action).toHaveCSS('transform', 'none')
  await page.mouse.up()

  await openPreview(page, 'card')
  const card = page.locator('.component-doc-preview .ui-card--interactive').first()
  await card.evaluate(element => {
    element.setAttribute('data-ui-motion', 'expressive')
  })
  await card.hover()
  await expect(card).toHaveCSS('transform', 'none')
})

test('a local reduction overrides nested motion presets and intensities', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openPreview(page, 'card')
  const preview = page.locator('.component-doc-preview').first()
  const action = preview.getByRole('button', { name: 'Choose plan', exact: true })
  const card = preview.locator('.ui-card--interactive').first()
  const token = (locator: Locator, name: string) =>
    locator.evaluate((element, key) => Number.parseFloat(getComputedStyle(element).getPropertyValue(key)), name)
  const travel = async () => ({
    press: await token(action, '--ui-press-scale'),
    lift: await token(card, '--ui-hover-lift')
  })

  await action.evaluate(element => {
    element.setAttribute('data-lumen-preset', 'aura')
  })
  await card.evaluate(element => {
    element.setAttribute('data-ui-motion', 'expressive')
  })
  expect(await travel()).toEqual({ press: 0.95, lift: -4 })

  await preview.evaluate(element => {
    element.setAttribute('data-ui-motion', 'reduce')
  })
  expect(await travel()).toEqual({ press: 1, lift: 0 })

  await preview.evaluate(element => {
    element.removeAttribute('data-ui-motion')
  })
  expect(await travel()).toEqual({ press: 0.95, lift: -4 })
})

test('a scoped title role sizes only the intended error state', async ({ page }) => {
  await openPreview(page, 'error-state')
  const preview = page.locator('.component-doc-preview')
  const titles = preview.locator('[data-slot="error-state-title"]')
  const siblingSize = await titles.nth(1).evaluate(element => getComputedStyle(element).fontSize)

  await preview
    .locator('.ui-error-state')
    .first()
    .evaluate(element => {
      element.style.setProperty('--ui-text-title', '26px')
      element.style.setProperty('--ui-text-title-leading', '1.5')
    })

  await expect(titles.first()).toHaveCSS('font-size', '26px')
  await expect(titles.first()).toHaveCSS('line-height', '39px')
  await expect(titles.nth(1)).toHaveCSS('font-size', siblingSize)
})

test('tonal cards remain flat and opaque in light and dark schemes', async ({ page }) => {
  await openPreview(page, 'card')
  const renderedCard = page.locator('.component-doc-preview .ui-card--muted').first()
  // Move the real component outside the isolated docs preview so root appearance scopes apply.
  await renderedCard.evaluate(element => {
    element.setAttribute('data-v6-tonal-card', '')
    document.body.append(element)
  })
  const card = page.locator('[data-v6-tonal-card]')

  for (const scheme of ['light', 'dark', 'santi020k-light', 'santi020k-dark']) {
    await page.evaluate(value => {
      document.documentElement.setAttribute('data-theme', value)
      document.querySelector('.component-doc-preview')?.removeAttribute('data-theme')
    }, scheme)
    await expect(card).toHaveCSS('box-shadow', 'none')
    await expect(card).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    const background = await card.evaluate(element => getComputedStyle(element).backgroundColor)
    expect(background).not.toBe('transparent')
    expect(background).not.toContain('rgba')
  }
})

test('selected tabs retain a visible indicator in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await openPreview(page, 'tabs')
  const selected = page.locator('.component-doc-preview').getByRole('tab', { selected: true }).first()
  await expect(selected).toHaveCSS('outline-style', 'solid')
  await expect(selected).toHaveCSS('outline-width', '2px')
  await selected.focus()
  await selected.press('ArrowRight')
  const next = page.locator('.component-doc-preview').getByRole('tab', { selected: true }).first()
  await expect(next).toBeFocused()
  await expect(next).toHaveCSS('outline-style', 'solid')
})

// Exercise the stylesheet matrix on actual rendered Button examples. API prop mapping has
// adapter unit coverage; changing classes here isolates prominence, state, and palette rules.
for (const tone of ['danger', 'success']) {
  test(`${tone} button tone preserves prominence and loading while disabled stays neutral`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPreview(page, 'button')
    const preview = page.locator('.component-doc-preview')
    const button = preview.locator(`.ui-button--tone-${tone}`).first()
    const disabled = preview.getByRole('button', { name: 'Disabled', exact: true })
    const neutral = await disabled.evaluate(element => ({
      background: getComputedStyle(element).backgroundColor,
      color: getComputedStyle(element).color
    }))

    for (const variant of ['default', 'primary', 'destructive', 'secondary', 'outline', 'ghost', 'link']) {
      await button.evaluate(
        (element, values) => {
          element.setAttribute('class', `ui-button ui-button--${values.variant} ui-button--tone-${values.tone}`)
          element.removeAttribute('disabled')
          element.removeAttribute('aria-busy')
        },
        { tone, variant }
      )
      await button.evaluate(async element => {
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => {
            resolve()
          })
        )
        await Promise.all(element.getAnimations().map(animation => animation.finished))
      })
      const active = await button.evaluate(element => ({
        background: getComputedStyle(element).backgroundColor,
        color: getComputedStyle(element).color
      }))
      if (variant === 'ghost' || variant === 'link') {
        expect(active.background).toBe('rgba(0, 0, 0, 0)')
      } else {
        expect(active.background).not.toBe('rgba(0, 0, 0, 0)')
      }
      expect(active.color).not.toBe(neutral.color)

      await button.evaluate(element => {
        element.setAttribute('disabled', '')
      })
      await expect(button).toHaveCSS('color', neutral.color)
      if (variant !== 'ghost' && variant !== 'link') {
        await expect(button).toHaveCSS('background-color', neutral.background)
      }

      await button.evaluate(element => {
        element.classList.add('ui-button--loading')
        element.setAttribute('aria-busy', 'true')
      })
      await expect(button).toHaveCSS('background-color', active.background)
      await expect(button).toHaveCSS('color', active.color)
      await expect(button).toHaveCSS('transform', 'none')
    }
  })
}

test('nested santi020k success colors stop at an inner theme boundary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'button')
  const preview = page.locator('.component-doc-preview')
  await preview.evaluate(element => {
    element.setAttribute('data-theme', 'santi020k-light')
  })
  const button = preview.getByRole('button', { name: 'Publish update', exact: true })
  await expect(button).toHaveCSS('background-color', 'rgb(48, 105, 73)')
  await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')

  await preview.evaluate(element => {
    element.setAttribute('data-theme', 'santi020k-dark')
  })
  await expect(button).toHaveCSS('background-color', 'rgb(135, 181, 156)')
  await expect(button).toHaveCSS('color', 'rgb(20, 20, 20)')

  await button.evaluate(element => {
    const inner = document.createElement('div')
    inner.setAttribute('data-theme', 'light')
    element.before(inner)
    inner.append(element)
  })
  await expect(button).toHaveCSS('background-color', 'rgb(26, 112, 75)')
  await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
})

// v6 filled buttons layer a 1px tactile edge over the default theme's small shadow; dark mode swaps the
// ambient layer for an inset top highlight. Exact values prove which scheme and preset a button resolved.
const tactileEdge = 'rgba(255, 255, 255, 0.14) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.16) 0px -1px 0px 0px inset'
const defaultButtonMaterial = {
  dark: `${tactileEdge}, rgba(0, 0, 0, 0.32) 0px 1px 2px 0px, rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset`,
  light: `${tactileEdge}, rgba(26, 26, 35, 0.05) 0px 1px 2px 0px, rgba(26, 26, 35, 0.06) 0px 1px 3px -1px`
}

for (const scheme of ['light', 'dark'] as const) {
  test(`default controls retain their identity across nested theme boundaries in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPreview(page, 'button')
    const preview = page.locator('.component-doc-preview')
    const action = preview.getByRole('button', { name: 'Default', exact: true })
    await preview.evaluate((element, value) => {
      element.setAttribute('data-theme', value)
      element.setAttribute('data-lumen-preset', 'default')
    }, scheme)
    await expect(action).toHaveCSS('box-shadow', defaultButtonMaterial[scheme])
    await settleTransitions(action)
    const defaultFill = await action.evaluate(element => getComputedStyle(element).backgroundColor)
    const radius = await action.evaluate(element => {
      const style = getComputedStyle(element)

      return { height: element.getBoundingClientRect().height, radius: Number.parseFloat(style.borderRadius) }
    })
    expect(radius.radius).toBeLessThan(radius.height / 2)

    await preview.evaluate(element => {
      element.setAttribute('data-lumen-preset', 'signal')
    })
    await expect(action).not.toHaveCSS('box-shadow', defaultButtonMaterial[scheme])
    await expect(action).not.toHaveCSS('background-color', defaultFill)

    await preview.evaluate(element => {
      element.removeAttribute('data-lumen-preset')
    })
    await expect(action).toHaveCSS('box-shadow', defaultButtonMaterial[scheme])
    await expect(action).toHaveCSS('background-color', defaultFill)
  })
}

test('checkbox marks follow semantic ink across inherited default and named theme scopes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'checkbox')
  const preview = page.locator('.component-doc-preview')
  const checked = preview.locator('input[name="terms"]')
  const mixed = preview.locator('input[name="permissions"]')
  await mixed.evaluate(element => {
    if (element instanceof HTMLInputElement) element.indeterminate = true
  })

  for (const appearance of [
    { root: 'dark', preset: 'default', scheme: '' },
    { root: 'light', preset: 'default', scheme: 'dark' },
    { root: 'dark', preset: 'default', scheme: 'light' },
    { root: 'dark', preset: 'glass', scheme: '' },
    { root: 'dark', preset: 'paper', scheme: '' }
  ]) {
    await preview.evaluate((element, value) => {
      document.documentElement.setAttribute('data-theme', value.root)
      document.documentElement.removeAttribute('data-lumen-preset')
      element.removeAttribute('data-theme')
      element.setAttribute('data-lumen-preset', value.preset)
      if (value.scheme) element.setAttribute('data-lumen-scheme', value.scheme)
      else element.removeAttribute('data-lumen-scheme')
    }, appearance)

    for (const checkbox of [checked, mixed]) {
      await settleTransitions(checkbox)
      const colors = await checkbox.evaluate(element => {
        const probe = document.createElement('span')
        probe.style.color = 'hsl(var(--on-brand))'
        element.parentElement?.append(probe)
        const expected = getComputedStyle(probe).color
        const glyph = getComputedStyle(element, '::before')
        const result = {
          expected,
          fill: getComputedStyle(element).backgroundColor,
          ink: glyph.borderBottomColor,
          stroke: glyph.borderBottomWidth,
          style: glyph.borderBottomStyle
        }
        probe.remove()
        return result
      })
      expect(colors.ink).toBe(colors.expected)
      expect(colors.ink).not.toBe(colors.fill)
      expect(colors.stroke).toBe('2px')
      expect(colors.style).toBe('solid')
    }
  }
})

test('preset-only default controls inherit the dark scheme and keep the default material', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPreview(page, 'button')
  const preview = page.locator('.component-doc-preview')
  await preview.evaluate(element => {
    document.documentElement.setAttribute('data-theme', 'lumen-dark')
    document.documentElement.removeAttribute('data-lumen-preset')
    element.removeAttribute('data-theme')
    element.setAttribute('data-lumen-preset', 'default')
  })
  await expect(preview.getByRole('button', { name: 'Default', exact: true })).toHaveCSS(
    'box-shadow',
    defaultButtonMaterial.dark
  )
})
