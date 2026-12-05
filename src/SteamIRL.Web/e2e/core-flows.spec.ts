import { expect, test } from '@playwright/test'

test('catalogue opens the seeded volleyball activity', async ({ page }) => {
  await page.goto('/#/activities/volleyball')
  await expect(page).toHaveURL(/#\/activities\/volleyball$/)
  await expect(page.getByRole('heading', { name: 'Волейбол', exact: true })).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Сведения об активности' })).toBeVisible()
})

test('library play button opens the play choices instead of the store page', async ({ page }) => {
  const activity = { id: '55555555-5555-5555-5555-555555555555', slug: 'basketball', name: 'Баскетбол', description: 'Командная игра с мячом.', bannerUrl: 'https://example.test/synthetic-library-banner.jpg' }
  await page.route('**/api/auth/session', route => route.fulfill({ json: { user: {
    id: '66666666-6666-6666-6666-666666666666', email: 'synthetic-player@example.test',
    displayName: 'Synthetic Player', isModerator: false,
  } } }))
  await page.route('**/api/me/library', route => route.fulfill({ json: [{ ...activity, addedAt: '2026-11-26T10:00:00Z' }] }))
  await page.route('**/api/activities', route => route.fulfill({ json: [activity] }))

  await page.goto('/#/')
  await expect(page.locator('.game-hero-image')).toHaveCSS('background-image', /synthetic-library-banner\.jpg/)
  await expect(page.locator('.game-hero-image')).toHaveCSS('background-repeat', 'repeat-x')
  await page.getByRole('link', { name: /ИГРАТЬ/ }).click()
  await expect(page).toHaveURL(/#\/play\/basketball$/)
  await expect(page.getByRole('heading', { name: 'Играть в Баскетбол' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Быстрая игра/ })).toHaveAttribute('href', '#/quick-play/basketball')
  await expect(page.getByRole('link', { name: /Создать игру/ })).toHaveAttribute('href', `#/sessions/new?activity=basketball&activityId=${activity.id}`)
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
  await expect(page.getByRole('heading', { name: 'Synthetic E2E Player' })).toBeVisible()
  await expect(page.getByText('СООБЩЕСТВО', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'SYNTHETIC E2E PLAYER', exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: 'SYNTHETIC E2E PLAYER', exact: true }).click()
  await expect(page.getByRole('menuitem', { name: 'Открыть мой профиль' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Войти в другой аккаунт' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Выйти из аккаунта' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitem', { name: 'Открыть мой профиль' })).toHaveCount(0)
  await page.locator('.steam-profile-nav-name').click()
  await expect(page).toHaveURL(/#\/me$/)
  await expect(page.getByText('Любимая активность', { exact: true })).toBeVisible()
  await expect(page.getByText('Статистика', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Комментарии' })).toBeVisible()
  await expect(page.getByLabel('Комментарий к профилю')).toBeVisible()
  const editProfile = page.getByRole('button', { name: 'Редактировать профиль' })
  await expect(editProfile).toBeEnabled()
  await editProfile.click()
  await expect(page.getByRole('heading', { name: 'Настроить внешний вид' })).toBeVisible()
  await page.getByLabel('Ссылка на аватар').fill('https://example.test/avatar.jpg')
  await page.getByLabel('Ссылка на фоновое изображение').fill('https://example.test/background.jpg')
  await page.getByLabel('Цвет темы в формате HEX').fill('#4fa3ff')
  await page.getByRole('button', { name: 'Сохранить оформление' }).click()
  await expect(page.getByRole('heading', { name: 'Настроить внешний вид' })).toHaveCount(0)
  await expect.poll(() => page.locator('.steam-profile').evaluate(element =>
    getComputedStyle(element).getPropertyValue('--profile-accent').trim())).toBe('#4fa3ff')
  await page.reload()
  await expect(page.locator('.steam-profile-avatar img')).toHaveAttribute('src', 'https://example.test/avatar.jpg')
  await expect(page.locator('.steam-profile-backdrop img')).toHaveAttribute('src', 'https://example.test/background.jpg')
  await expect.poll(() => page.locator('.steam-profile').evaluate(element =>
    getComputedStyle(element).getPropertyValue('--profile-accent').trim())).toBe('#4fa3ff')
  await page.getByLabel('Комментарий к профилю').fill('Синтетический комментарий E2E')
  await page.getByRole('button', { name: 'Отправить' }).click()
  await expect(page.getByText('Синтетический комментарий E2E')).toBeVisible()
  await expect(page.getByText('Все комментарии (1)')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Синтетический комментарий E2E')).toBeVisible()
  await page.getByRole('button', { name: 'Удалить' }).click()
  await expect(page.getByText('Синтетический комментарий E2E')).toHaveCount(0)
  await expect(page.getByText('Все комментарии (0)')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ещё…' })).toBeDisabled()
})

test('activity detail shows the library action without legacy game controls', async ({ page }) => {
  await page.goto('/#/activities/basketball')

  await expect(page.locator('.activity-showcase')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Добавить в библиотеку' })).toBeVisible()
  await expect(page.getByText('Создать игру', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Быстрая игра', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Играй рядом', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Площадки для игры', { exact: true })).toHaveCount(0)

  const visibleText = await page.locator('body').innerText()
  expect(visibleText).not.toContain('Фото 1')
  expect(visibleText).not.toContain('Фото 2')
  expect(visibleText).not.toContain('Видео')
  await expect(page.locator('.activity-media-strip button')).toHaveCount(4)
  await expect(page.getByLabel('Текст обзора')).toBeVisible()
  await expect(page.getByLabel('Текст обзора')).toBeDisabled()
  await expect(page.getByRole('link', { name: 'Войти, чтобы написать обзор' })).toBeVisible()
})

test('store exposes the moderated activity submission flow', async ({ page }) => {
  const activities = Array.from({ length: 7 }, (_, index) => ({
    id: `99999999-9999-4999-8999-99999999999${index}`, slug: `synthetic-store-${String.fromCharCode(97 + index)}`,
    name: index === 6 ? 'Newest Synthetic Store Activity' : `Synthetic Store Activity ${index + 1}`,
    description: 'Синтетическая карточка магазина.', bannerUrl: '', publishedAt: `2026-11-${String(20 + index).padStart(2, '0')}T10:00:00Z`,
  }))
  await page.route('**/api/activities', route => route.fulfill({ json: activities }))
  await page.goto('/#/store')
  await expect(page.locator('.coverflow-active').getByRole('heading', { name: 'Newest Synthetic Store Activity' })).toBeVisible()
  await expect(page.locator('.coverflow-card')).toHaveCount(6)
  await expect(page.getByRole('heading', { name: 'Все игры' })).toBeVisible()
  await expect(page.locator('.store-game-card')).toHaveCount(7)
  await expect(page.getByText('Волейбол')).toHaveCount(0)
  const action = page.getByRole('link', { name: /Добавить активность/ })
  await expect(action).toBeVisible()
  await action.click()
  await expect(page).toHaveURL(/#\/activities\/new$/)
  await expect(page.getByRole('heading', { name: 'Предложить активность' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Войти', exact: true })).toHaveAttribute('href', '#/login?returnTo=%2Factivities%2Fnew')
})

test('moderator edits the store event image and it covers the banner without repeating', async ({ page }) => {
  const initial = { kicker: 'Ближайшее событие', title: 'Тестовый турнир города уже скоро', description: 'Синтетическое описание события для браузерной проверки.', imageUrl: '', updatedAt: '2026-11-26T10:00:00Z' }
  await page.route('**/api/auth/session', route => route.fulfill({ json: { user: {
    id: '22222222-2222-2222-2222-222222222222', email: 'synthetic-moderator@example.test', displayName: 'Synthetic Moderator', isModerator: true,
  } } }))
  await page.route('**/api/activities', route => route.fulfill({ json: [] }))
  await page.route('**/api/store/event', route => route.fulfill({ json: initial }))
  await page.route('**/api/auth/csrf', route => route.fulfill({ json: { token: 'synthetic-csrf' } }))
  let updatePayload: Record<string, string> | undefined
  await page.route('**/api/moderation/store/event', async route => {
    updatePayload = route.request().postDataJSON()
    await route.fulfill({ json: { ...initial, ...updatePayload, updatedAt: '2026-11-26T10:01:00Z' } })
  })

  await page.goto('/#/store')
  await page.locator('.store-event').hover()
  await page.getByRole('button', { name: 'Редактировать баннер события' }).click()
  await page.getByLabel('HTTPS-ссылка на фотографию').fill('https://example.test/wide-event.jpg')
  await page.getByRole('button', { name: 'Сохранить фотографию' }).click()
  await expect.poll(() => updatePayload?.imageUrl).toBe('https://example.test/wide-event.jpg')
  await expect(page.locator('.store-event-image')).toHaveCSS('object-fit', 'cover')
  await expect(page.locator('.store-event-image')).toHaveCSS('background-image', 'none')
})

test('moderator sees two warnings before an activity is soft removed', async ({ page }) => {
  const activity = {
    id: '11111111-1111-1111-1111-111111111111', slug: 'synthetic-e2e-sport', name: 'Synthetic E2E Sport',
    description: 'Синтетическая запись для браузерной проверки предупреждений.', bannerUrl: '', creatorName: 'Synthetic Author',
    isRemoved: false, removedAt: null, removedByName: null, removalReason: '',
  }
  const earlierActivity = { ...activity, id: '77777777-7777-7777-7777-777777777777', slug: 'earlier-synthetic-sport', name: 'Earlier Synthetic Sport' }
  await page.route('**/api/auth/session', route => route.fulfill({ json: { user: {
    id: '22222222-2222-2222-2222-222222222222', email: 'synthetic-moderator@example.test',
    displayName: 'Synthetic Moderator', isModerator: true,
  } } }))
  await page.route('**/api/auth/csrf', route => route.fulfill({ json: { token: 'synthetic-csrf' } }))
  await page.route('**/api/moderation/activities', route => route.fulfill({ json: [earlierActivity, activity] }))
  let removalPayload: unknown
  await page.route(`**/api/moderation/activities/${activity.id}/remove`, async route => {
    removalPayload = route.request().postDataJSON()
    await route.fulfill({ json: { id: activity.id, slug: activity.slug, isRemoved: true } })
  })

  await page.goto('/#/moderation/catalogue')
  await expect(page.getByRole('heading', { name: 'Управление активностями' })).toBeVisible()
  const targetCard = page.locator('.activity-catalogue-list article').last()
  const cardHeight = await targetCard.evaluate(element => element.getBoundingClientRect().height)
  await targetCard.getByRole('button', { name: 'Удалить активность' }).click()
  await expect(targetCard.getByRole('dialog')).toContainText('Предупреждение 1 из 2')
  await expect.poll(() => targetCard.evaluate(element => element.getBoundingClientRect().height)).toBe(cardHeight)
  await page.getByRole('button', { name: 'Я понимаю последствия' }).click()
  await expect(page.getByText('Предупреждение 2 из 2')).toBeVisible()
  await page.getByLabel('Причина удаления').fill('Синтетическая причина удаления для E2E проверки.')
  await page.getByRole('button', { name: 'Пометить удалённой' }).click()
  await expect.poll(() => removalPayload).toEqual({ reason: 'Синтетическая причина удаления для E2E проверки.' })
  await expect(page.getByText('Предупреждение 2 из 2')).toHaveCount(0)
})

test('permanent activity deletion requires irreversible confirmation without stretching the card', async ({ page }) => {
  const activity = {
    id: '88888888-8888-8888-8888-888888888888', slug: 'removed-synthetic-sport', name: 'Removed Synthetic Sport',
    description: 'Синтетическая удалённая активность.', bannerUrl: '', creatorName: 'Synthetic Author', isRemoved: true,
    removedAt: '2026-11-26T10:00:00Z', removedByName: 'Synthetic Moderator', removalReason: 'Synthetic soft removal reason.',
  }
  await page.route('**/api/auth/session', route => route.fulfill({ json: { user: {
    id: '22222222-2222-2222-2222-222222222222', email: 'synthetic-moderator@example.test',
    displayName: 'Synthetic Moderator', isModerator: true,
  } } }))
  await page.route('**/api/auth/csrf', route => route.fulfill({ json: { token: 'synthetic-csrf' } }))
  await page.route('**/api/moderation/activities', route => route.fulfill({ json: [activity] }))
  let purgePayload: unknown
  await page.route(`**/api/moderation/activities/${activity.id}/purge`, async route => {
    purgePayload = route.request().postDataJSON()
    await route.fulfill({ json: { id: activity.id, slug: activity.slug, permanentlyDeleted: true } })
  })

  await page.goto('/#/moderation/catalogue')
  const card = page.locator('.activity-catalogue-list article')
  const cardHeight = await card.evaluate(element => element.getBoundingClientRect().height)
  await card.getByRole('button', { name: 'ПОЛНОЕ УДАЛЕНИЕ' }).click()
  await expect(card.getByRole('dialog')).toContainText('Необратимое действие · 1 из 2')
  await expect.poll(() => card.evaluate(element => element.getBoundingClientRect().height)).toBe(cardHeight)
  await page.getByRole('button', { name: 'Продолжить полное удаление' }).click()
  await page.getByLabel('Причина полного удаления').fill('Синтетическая причина полного удаления для E2E.')
  await page.getByRole('button', { name: 'Удалить без возможности восстановления' }).click()
  await expect.poll(() => purgePayload).toEqual({ reason: 'Синтетическая причина полного удаления для E2E.' })
})

test('moderator can remove a location from its card with a reason', async ({ page }) => {
  const locationId = '33333333-3333-3333-3333-333333333333'
  await page.route('**/api/auth/session', route => route.fulfill({ json: { user: {
    id: '22222222-2222-2222-2222-222222222222', email: 'synthetic-moderator@example.test',
    displayName: 'Synthetic Moderator', isModerator: true,
  } } }))
  await page.route('**/api/auth/csrf', route => route.fulfill({ json: { token: 'synthetic-csrf' } }))
  await page.route(`**/api/locations/${locationId}`, route => route.fulfill({ json: {
    id: locationId, name: 'Synthetic E2E Court', description: 'Синтетическая площадка.', address: 'Test address',
    latitude: 54.6872, longitude: 25.2797, updatedAt: '2026-11-26T10:00:00Z', sourceUrl: '',
    sourceCheckedAt: '2026-11-26T10:00:00Z', coordinateNote: 'Тестовые координаты.', accessNotes: 'Тестовый доступ.',
    activities: [{ id: '44444444-4444-4444-4444-444444444444', slug: 'basketball', name: 'Баскетбол' }], revision: 1,
  } }))
  await page.route('**/api/sessions?*', route => route.fulfill({ json: { items: [], page: 1, pageSize: 20, hasMore: false } }))
  let removalPayload: unknown
  await page.route(`**/api/moderation/locations/${locationId}/remove`, async route => {
    removalPayload = route.request().postDataJSON()
    await route.fulfill({ json: { id: locationId, status: 'Removed', affectedSessions: 2, removedAt: '2026-11-26T10:01:00Z' } })
  })

  await page.goto(`/#/locations/${locationId}?activity=basketball`)
  await expect(page.getByRole('heading', { name: 'Synthetic E2E Court' })).toBeVisible()
  await page.getByRole('button', { name: 'Удалить с карты' }).click()
  await page.getByLabel('Причина').fill('Синтетическая причина снятия площадки с карты.')
  await page.getByRole('button', { name: 'Подтвердить снятие' }).click()
  await expect.poll(() => removalPayload).toEqual({ reason: 'Синтетическая причина снятия площадки с карты.' })
  await expect(page.getByRole('heading', { name: 'Площадка удалена с карты' })).toBeVisible()
  await expect(page.getByText(/Отменено активных игр: 2/)).toBeVisible()
})
