import { expect, type Page } from '@playwright/test'

export const chooseMotionOption = async (page: Page, label: string, option: string): Promise<void> => {
  const playground = page.locator('[data-motion-playground]')
  const trigger = playground.getByRole('combobox', { name: label, exact: true })

  // Wait for Select to enhance its native fallback before opening the list.
  await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
  await trigger.click()
  const list = playground.getByRole('listbox', { name: label, exact: true })

  await list.getByRole('option', { name: option, exact: true }).click()
  await expect(trigger).toHaveText(option)
  await expect(list).toBeHidden()
}
