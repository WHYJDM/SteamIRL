export interface StoreEvent {
  kicker: string
  title: string
  description: string
  imageUrl: string
  updatedAt: string
}

async function result<T>(request: Promise<Response>): Promise<T> {
  const response = await request
  if (!response.ok) {
    const problem = await response.json().catch(() => ({})) as { title?: string; errors?: Record<string, string[]> }
    throw new Error(problem.errors ? Object.values(problem.errors).flat()[0] : problem.title ?? 'Не удалось сохранить баннер.')
  }
  return response.json() as Promise<T>
}

export const getStoreEvent = (signal?: AbortSignal) => result<StoreEvent>(fetch('/api/store/event', { signal, cache: 'no-store' }))

export async function updateStoreEvent(imageUrl: string) {
  const csrf = await result<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return result<StoreEvent>(fetch('/api/moderation/store/event', {
    method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.token },
    body: JSON.stringify({ imageUrl }),
  }))
}
