export interface LibraryActivity {
  id: string
  slug: string
  name: string
  description: string
  addedAt: string
}

export async function getMyLibrary(signal: AbortSignal): Promise<LibraryActivity[]> {
  const response = await fetch('/api/me/library', { signal, credentials: 'same-origin', headers: { Accept: 'application/json' } })
  if (response.status === 401) throw new Error('Войди, чтобы открыть свою библиотеку.')
  if (!response.ok) throw new Error('Не удалось загрузить библиотеку. Попробуй ещё раз.')
  return response.json() as Promise<LibraryActivity[]>
}
