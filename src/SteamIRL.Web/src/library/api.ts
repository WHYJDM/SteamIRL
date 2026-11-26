export interface LibraryActivity {
  id: string
  slug: string
  name: string
  description: string
  bannerUrl: string
  addedAt: string
}

export async function getMyLibrary(signal: AbortSignal): Promise<LibraryActivity[]> {
  const response = await fetch('/api/me/library', { signal, credentials: 'same-origin', headers: { Accept: 'application/json' } })
  if (response.status === 401) throw new Error('Войди, чтобы открыть свою библиотеку.')
  if (!response.ok) throw new Error('Не удалось загрузить библиотеку. Попробуй ещё раз.')
  return response.json() as Promise<LibraryActivity[]>
}

export async function addToMyLibrary(activityId: string): Promise<LibraryActivity> {
  const csrfResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
  if (!csrfResponse.ok) throw new Error('Не удалось подготовить действие. Обнови страницу и попробуй снова.')
  const { token } = await csrfResponse.json() as { token: string }
  const response = await fetch(`/api/me/library/${encodeURIComponent(activityId)}`, {
    method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': token },
  })
  if (response.status === 401) throw new Error('Сессия завершена. Войди в аккаунт снова.')
  if (!response.ok) throw new Error('Не удалось добавить активность в библиотеку. Попробуй ещё раз.')
  return response.json() as Promise<LibraryActivity>
}
