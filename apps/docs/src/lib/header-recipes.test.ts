// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, expect, test } from 'vitest'

import { PageHeaderRecipe } from '../../../../packages/lumen/templates/react/page-header/src/lumen/page-header.js'
import { SectionHeaderRecipe } from '../../../../packages/lumen/templates/react/section-header/src/lumen/section-header.js'

afterEach(() => {
  document.body.replaceChildren()
})

test('page headers preserve translated navigation, identity and independent actions', () => {
  document.body.innerHTML = renderToStaticMarkup(
    createElement(PageHeaderRecipe, {
      title: 'Operaciones de cartera',
      headingId: 'page-title',
      description: 'Revisa la actividad.',
      breadcrumbs: [{ href: '/workspace', label: 'Espacio de trabajo' }],
      breadcrumbLabel: 'Ruta de navegación',
      status: 'Activo',
      actionsLabel: 'Acciones de la página',
      actions: createElement('button', { type: 'button' }, 'Exportar informe')
    })
  )
  expect(document.querySelector('header')?.hasAttribute('aria-labelledby')).toBe(false)
  expect(document.getElementById('page-title')?.closest('h1')?.getAttribute('data-slot')).toBe('page-header-title')
  expect(document.querySelector('[data-slot="page-header-body"] .ui-badge')?.textContent).toBe('Activo')
  expect(document.querySelector('nav')?.getAttribute('aria-label')).toBe('Ruta de navegación')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('Operaciones de cartera')
  expect(document.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Acciones de la página')
  expect(document.querySelector('button')?.closest('a')).toBeNull()
})

test('optional content leaves no action or breadcrumb containers and section counts retain zero', () => {
  document.body.innerHTML = renderToStaticMarkup(
    createElement(PageHeaderRecipe, { title: 'Workspace', headingId: 'page-title' })
  )
  expect(document.querySelector('nav')).toBeNull()
  expect(document.querySelector('[role="group"]')).toBeNull()
  expect(document.querySelector('.ui-badge')).toBeNull()
  expect(document.querySelector('p')).toBeNull()
  expect(document.querySelector('[data-slot="page-header-body"]')).toBeNull()
  document.body.innerHTML = renderToStaticMarkup(
    createElement(SectionHeaderRecipe, { title: 'Records', headingId: 'section-title', level: 3, count: '0 records' })
  )
  expect(document.getElementById('section-title')?.textContent).toBe('Records')
  expect(document.getElementById('section-title')?.closest('h3')?.textContent).toBe('Records (0 records)')
  expect(document.querySelector('[data-slot="section-header-count"]')?.textContent).toBe(' (0 records)')
  expect(document.querySelector('[role="group"]')).toBeNull()
})
