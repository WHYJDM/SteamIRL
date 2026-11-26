export type ActivitySubmissionState = 'Pending' | 'Approved' | 'Rejected'

export interface ActivitySubmission {
  id: string
  name: string
  slug: string
  category: string
  description: string
  bannerUrl: string
  videoUrl: string
  photoUrls: string[]
  state: ActivitySubmissionState
  authorName: string
  submittedAt: string
  decision: { action: 'Approve' | 'Reject'; reason: string; decidedAt: string; moderatorName: string } | null
}

export interface ActivitySubmissionPayload {
  name: string
  slug: string
  category: string
  description: string
  bannerUrl: string
  videoUrl: string
  photoUrls: string[]
}

export interface ModeratedActivity {
  id: string; slug: string; name: string; description: string; bannerUrl: string; creatorName: string | null
  isRemoved: boolean; removedAt: string | null; removedByName: string | null; removalReason: string
}

async function response<T>(request: Promise<Response>): Promise<T> {
  let result: Response
  try { result = await request } catch { throw new Error('Нет связи с сервером. Проверь подключение и повтори попытку.') }
  if (!result.ok) {
    const problem = await result.json().catch(() => ({})) as { title?: string; errors?: Record<string, string[]> }
    throw new Error(problem.errors ? Object.values(problem.errors).flat()[0] : problem.title ?? 'Не удалось отправить заявку.')
  }
  return result.json() as Promise<T>
}

export async function submitActivity(payload: ActivitySubmissionPayload): Promise<ActivitySubmission> {
  const csrf = await response<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return response(fetch('/api/activity-submissions', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.token }, body: JSON.stringify(payload),
  }))
}

export const getMyActivitySubmissions = (signal?: AbortSignal) => response<ActivitySubmission[]>(fetch('/api/me/activity-submissions', { signal, credentials: 'same-origin', cache: 'no-store' }))

export const getActivitySubmissionQueue = (state: ActivitySubmissionState, signal?: AbortSignal) => response<ActivitySubmission[]>(fetch(`/api/moderation/activity-submissions?state=${state}`, { signal, credentials: 'same-origin', cache: 'no-store' }))

export async function decideActivitySubmission(id: string, action: 'Approve' | 'Reject', reason: string): Promise<ActivitySubmission> {
  const csrf = await response<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return response(fetch(`/api/moderation/activity-submissions/${encodeURIComponent(id)}/decision`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.token }, body: JSON.stringify({ action, reason }),
  }))
}

export const getModeratedActivities = (signal?: AbortSignal) => response<ModeratedActivity[]>(fetch('/api/moderation/activities', { signal, credentials: 'same-origin', cache: 'no-store' }))

export async function removePublishedActivity(id: string, reason: string) {
  const csrf = await response<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return response<{ id: string; slug: string; isRemoved: boolean }>(fetch(`/api/moderation/activities/${encodeURIComponent(id)}/remove`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.token }, body: JSON.stringify({ reason }),
  }))
}

export async function restorePublishedActivity(id: string) {
  const csrf = await response<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return response<{ id: string; slug: string; isRemoved: boolean }>(fetch(`/api/moderation/activities/${encodeURIComponent(id)}/restore`, {
    method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf.token },
  }))
}

export async function purgePublishedActivity(id: string, reason: string) {
  const csrf = await response<{ token: string }>(fetch('/api/auth/csrf', { credentials: 'same-origin' }))
  return response<{ id: string; slug: string; permanentlyDeleted: boolean }>(fetch(`/api/moderation/activities/${encodeURIComponent(id)}/purge`, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf.token },
    body: JSON.stringify({ reason }),
  }))
}
