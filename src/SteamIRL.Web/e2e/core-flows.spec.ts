import { expect, test } from '@playwright/test'

test('catalogue leads to seeded sport locations', async ({ page }) => {
  await page.goto('/#/activities/volleyball')
  await expect(page).toHaveURL(/#\/activities\/volleyball$/)
  await expect(page.getByRole('heading', { name: /Волейбол/ })).toBeVisible()
  await expect(page.getByText(/Белого моста|Kaukysos/i).first()).toBeVisible()
})

test('a synthetic user can register and open the private profile', async ({ page }) => {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`
  await page.goto('/#/register')
  await page.getByLabel('Псевдоним').fill('Synthetic E2E Player')
  await page.getByLabel('Email').fill(`synthetic-e2e-${suffix}@example.test`)
  await page.getByLabel('Пароль', { exact: true }).fill('SyntheticPass1')
  await page.getByLabel('Повтори пароль').fill('SyntheticPass1')
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()

  await expect(page).toHaveURL(/#\/me$/)
  await expect(page.getByRole('heading', { name: 'Мой профиль' })).toBeVisible()
  await expect(page.getByLabel('Публичный псевдоним')).toHaveValue('Synthetic E2E Player')
})
