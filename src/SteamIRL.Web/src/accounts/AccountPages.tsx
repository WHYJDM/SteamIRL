import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { ApiError, createProfileComment, deleteProfileComment, getProfileComments, getPublicProfile, login, register, updateProfile } from './api'
import type { ProfileComment, PublicProfile } from './api'
import { useAuth } from './AuthContext'

export function useRoute() {
  const read = () => window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : '/'
  const [route, setRoute] = useState(read)
  useEffect(() => { const changed = () => { setRoute(read()); if (window.location.hash.startsWith('#/')) window.scrollTo(0, 0) }; window.addEventListener('hashchange', changed); return () => window.removeEventListener('hashchange', changed) }, [])
  return route
}

export function AccountPage({ route }: { route: string }) {
  const { user, error, retry } = useAuth()
  const [path, query = ''] = route.split('?')
  const requestedReturn = new URLSearchParams(query).get('returnTo')
  const returnTo = requestedReturn?.startsWith('/') && !requestedReturn.startsWith('//') && !requestedReturn.startsWith('/login') && !requestedReturn.startsWith('/register')
    ? requestedReturn : '/me'
  if (route.startsWith('/profiles/')) return <PublicProfilePage id={route.slice('/profiles/'.length)} />
  if (error) return <section className="account-panel"><h1>Аккаунт недоступен</h1><p role="alert">{error}</p><button className="retry" onClick={retry}>Повторить</button></section>
  if (user === undefined) return <p className="notice" role="status">Проверяем вход…</p>
  if (route === '/me') return user ? <MyProfile /> : <section className="account-panel"><h1>Войди в аккаунт</h1><p>Чтобы открыть свой профиль, нужно войти.</p><a className="primary-link" href="#/login">Войти</a></section>
  if (path === '/login' || path === '/register') return user
    ? <section className="account-panel"><h1>Ты уже в аккаунте</h1><a className="primary-link" href={`#${returnTo}`}>{returnTo === '/me' ? 'Открыть профиль' : 'Вернуться к действию'}</a></section>
    : <AuthForm key={route} mode={path === '/register' ? 'register' : 'login'} returnTo={returnTo} />
  return <section className="account-panel"><h1>Страница не найдена</h1><a href="#/">Вернуться к активностям</a></section>
}

function AuthForm({ mode, returnTo }: { mode: 'login' | 'register'; returnTo: string }) {
  const { setUser } = useAuth()
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<ApiError | null>(null)
  const signingUp = mode === 'register'
  const fieldError = (name: string) => failure?.fields[name]?.join(' ')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setFailure(null)
    if (signingUp && password !== confirmation) { setFailure(new ApiError('Пароли не совпадают.', { confirmation: ['Повтори тот же пароль.'] })); return }
    if (signingUp && (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password))) {
      setFailure(new ApiError('Проверь пароль.', { password: ['Добавь заглавную и строчную латинские буквы, а также цифру.'] })); return
    }
    setBusy(true)
    try {
      const user = signingUp ? await register({ email, password, displayName }) : await login({ email, password })
      setUser(user)
      window.location.hash = returnTo
    } catch (error) { setFailure(error instanceof ApiError ? error : new ApiError('Не удалось выполнить действие.')) }
    finally { setBusy(false) }
  }

  return <section className="account-panel" aria-labelledby="account-title">
    <a className="back-link" href="#/">← К активностям</a>
    <p className="eyebrow">Твоя компания для игры</p>
    <h1 id="account-title">{signingUp ? 'Создать аккаунт' : 'С возвращением'}</h1>
    <p className="form-intro">{signingUp ? 'Другие игроки увидят твой псевдоним. Email останется приватным.' : 'Войди, чтобы открыть свой профиль.'}</p>
    <form onSubmit={submit} aria-busy={busy}>
      <fieldset disabled={busy}>
        {signingUp && <div className="form-field"><label htmlFor="displayName">Псевдоним</label><input id="displayName" name="displayName" autoComplete="nickname" required minLength={2} maxLength={60} value={displayName} onChange={e => setDisplayName(e.target.value)} aria-invalid={!!fieldError('displayName')} aria-describedby={fieldError('displayName') ? 'displayName-error' : undefined} />{fieldError('displayName') && <span id="displayName-error" className="field-error">{fieldError('displayName')}</span>}</div>}
        <div className="form-field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} aria-invalid={!!fieldError('email')} aria-describedby={fieldError('email') ? 'email-error' : undefined} />{fieldError('email') && <span id="email-error" className="field-error">{fieldError('email')}</span>}</div>
        <div className="form-field"><label htmlFor="password">Пароль</label><input id="password" name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} required minLength={signingUp ? 10 : undefined} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} aria-invalid={!!fieldError('password')} aria-describedby={[signingUp ? 'password-hint' : '', fieldError('password') ? 'password-error' : ''].filter(Boolean).join(' ') || undefined} />{signingUp && <span id="password-hint" className="field-hint">10–128 символов, заглавная и строчная латинские буквы, цифра.</span>}{fieldError('password') && <span id="password-error" className="field-error">{fieldError('password')}</span>}</div>
        {signingUp && <div className="form-field"><label htmlFor="confirmation">Повтори пароль</label><input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required maxLength={128} value={confirmation} onChange={e => setConfirmation(e.target.value)} aria-invalid={!!fieldError('confirmation')} aria-describedby={fieldError('confirmation') ? 'confirmation-error' : undefined} />{fieldError('confirmation') && <span id="confirmation-error" className="field-error">{fieldError('confirmation')}</span>}</div>}
        {failure && <p className="form-error" role="alert">{failure.message}</p>}
        <button className="submit-button" type="submit">{busy ? 'Подожди…' : signingUp ? 'Зарегистрироваться' : 'Войти'}</button>
      </fieldset>
    </form>
    <p className="form-switch">{signingUp ? 'Уже есть аккаунт?' : 'Первый раз здесь?'} <a href={`${signingUp ? '#/login' : '#/register'}${returnTo === '/me' ? '' : `?returnTo=${encodeURIComponent(returnTo)}`}`}>{signingUp ? 'Войти' : 'Создать аккаунт'}</a></p>
  </section>
}

function MyProfile() {
  const { user } = useAuth()
  if (!user) return null
  return <ProfileVisual profileId={user.id} displayName={user.displayName} avatarUrl={user.avatarUrl} backgroundUrl={user.backgroundUrl} themeColor={user.themeColor} own />
}

function PublicProfilePage({ id }: { id: string }) {
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController(); setProfile(null); setError('')
    getPublicProfile(id, controller.signal).then(setProfile).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Не удалось загрузить профиль.')
    })
    return () => controller.abort()
  }, [id])
  if (error) return <section className="account-panel"><h1>Профиль недоступен</h1><p role="alert">{error}</p></section>
  return profile ? <ProfileVisual profileId={profile.id} displayName={profile.displayName} avatarUrl={profile.avatarUrl} backgroundUrl={profile.backgroundUrl} themeColor={profile.themeColor} /> : <p className="notice" role="status">Загружаем профиль…</p>
}

type ProfileAppearance = { displayName: string; avatarUrl: string; backgroundUrl: string; themeColor: string }

function ProfileVisual({ profileId, displayName, avatarUrl = '', backgroundUrl = '', themeColor = '#d5f37c', own = false }: { profileId: string; displayName: string; avatarUrl?: string; backgroundUrl?: string; themeColor?: string; own?: boolean }) {
  const { user: viewer, setUser } = useAuth()
  const initialAppearance = { displayName, avatarUrl, backgroundUrl, themeColor: /^#[0-9a-f]{6}$/i.test(themeColor) ? themeColor : '#d5f37c' }
  const [appearance, setAppearance] = useState<ProfileAppearance>(initialAppearance)
  const [draft, setDraft] = useState<ProfileAppearance>(initialAppearance)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [comments, setComments] = useState<ProfileComment[] | null>(null)
  const [commentBody, setCommentBody] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [commentError, setCommentError] = useState('')
  const initial = appearance.displayName.trim().slice(0, 1).toLocaleUpperCase('ru') || 'S'
  const profileStyle = { '--profile-accent': appearance.themeColor } as CSSProperties

  useEffect(() => {
    const controller = new AbortController(); setComments(null); setCommentError('')
    getProfileComments(profileId, controller.signal).then(setComments).catch((failure: unknown) => {
      if (!controller.signal.aborted) setCommentError(failure instanceof Error ? failure.message : 'Не удалось загрузить комментарии.')
    })
    return () => controller.abort()
  }, [profileId])

  async function saveAppearance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!own || busy) return
    setBusy(true); setSaveError('')
    try {
      const updated = await updateProfile(draft)
      const saved = { displayName: updated.displayName, avatarUrl: updated.avatarUrl ?? '', backgroundUrl: updated.backgroundUrl ?? '', themeColor: updated.themeColor ?? '#d5f37c' }
      setAppearance(saved); setDraft(saved); setUser(updated); setEditing(false)
    } catch (failure) { setSaveError(failure instanceof Error ? failure.message : 'Не удалось сохранить оформление профиля.') }
    finally { setBusy(false) }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const body = commentBody.trim()
    if (!viewer || !body || commentBusy) return
    setCommentBusy(true); setCommentError('')
    try {
      const created = await createProfileComment(profileId, body)
      setComments(value => [created, ...(value ?? [])]); setCommentBody('')
    } catch (failure) { setCommentError(failure instanceof Error ? failure.message : 'Не удалось отправить комментарий.') }
    finally { setCommentBusy(false) }
  }

  async function removeComment(commentId: string) {
    if (!viewer || commentBusy) return
    setCommentBusy(true); setCommentError('')
    try { await deleteProfileComment(profileId, commentId); setComments(value => value?.filter(comment => comment.id !== commentId) ?? []) }
    catch (failure) { setCommentError(failure instanceof Error ? failure.message : 'Не удалось удалить комментарий.') }
    finally { setCommentBusy(false) }
  }

  return <section className="steam-profile" aria-labelledby="profile-title" style={profileStyle}>
    <div className="steam-profile-backdrop" aria-hidden="true">{appearance.backgroundUrl && <img src={appearance.backgroundUrl} alt="" onError={event => { event.currentTarget.hidden = true }} onLoad={event => { event.currentTarget.hidden = false }} />}<span /><i /><b /></div>
    <div className="steam-profile-shell">
      <header className="steam-profile-hero">
        <div className="steam-profile-avatar" aria-hidden="true"><span>{initial}</span>{appearance.avatarUrl && <img src={appearance.avatarUrl} alt="" onError={event => { event.currentTarget.hidden = true }} onLoad={event => { event.currentTarget.hidden = false }} />}</div>
        <div className="steam-profile-identity"><h1 id="profile-title">{appearance.displayName}</h1></div>
        <aside className="steam-profile-level"><div><strong>Уровень</strong><span>—</span></div><p><i aria-hidden="true">↗</i><span><strong>Уровень пока не рассчитан</strong><small>Визуальный макет профиля</small></span></p></aside>
        <div className="steam-profile-actions" aria-label="Действия профиля"><button type="button" disabled={!own} onClick={() => { setDraft(appearance); setSaveError(''); setEditing(value => !value) }}>{own ? 'Редактировать профиль' : 'Написать'}</button><button type="button" disabled>Ещё…</button></div>
      </header>

      {own && editing && <form className="profile-appearance-editor" onSubmit={saveAppearance}>
        <div className="profile-editor-heading"><div><p className="eyebrow">Оформление профиля</p><h2>Настроить внешний вид</h2></div><button type="button" onClick={() => { setDraft(appearance); setEditing(false); setSaveError('') }}>Закрыть</button></div>
        <fieldset disabled={busy}>
          <label><span>Псевдоним</span><input required minLength={2} maxLength={60} value={draft.displayName} onChange={event => setDraft(value => ({ ...value, displayName: event.target.value }))} /></label>
          <label><span>Ссылка на аватар</span><input type="url" pattern="https://.*" value={draft.avatarUrl} onChange={event => setDraft(value => ({ ...value, avatarUrl: event.target.value }))} placeholder="https://example.com/avatar.jpg" /><small>Прямая HTTPS-ссылка на изображение.</small></label>
          <label className="profile-editor-wide"><span>Ссылка на фоновое изображение</span><input type="url" pattern="https://.*" value={draft.backgroundUrl} onChange={event => setDraft(value => ({ ...value, backgroundUrl: event.target.value }))} placeholder="https://example.com/background.jpg" /><small>Изображение заполнит весь фон страницы профиля.</small></label>
          <label className="profile-theme-color"><span>Цвет темы</span><div><input type="color" value={draft.themeColor} onChange={event => setDraft(value => ({ ...value, themeColor: event.target.value }))} /><input pattern="#[0-9a-fA-F]{6}" value={draft.themeColor} onChange={event => setDraft(value => ({ ...value, themeColor: event.target.value }))} aria-label="Цвет темы в формате HEX" /></div></label>
        </fieldset>
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
        <button className="profile-editor-save" type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить оформление'}</button>
      </form>}

      <div className="steam-profile-layout">
        <main className="steam-profile-main">
          <section className="profile-panel profile-favourite"><div className="profile-panel-title"><span>Любимая активность</span><small>Пока не выбрана</small></div><div className="profile-favourite-card"><div className="profile-activity-art" aria-hidden="true"><span>↗</span></div><div><p>Твоя главная активность</p><h2>Выбери любимый спорт</h2><span>Здесь позже появятся игровое время, достижения и недавняя активность.</span></div></div><div className="profile-progress"><span /><p>Данные появятся после подключения статистики профиля</p></div></section>
          <section className="profile-panel profile-showcase"><div className="profile-panel-title"><span>Витрина сообщества</span><small>Макет</small></div><div className="profile-showcase-grid"><article><b aria-hidden="true">▧</b><strong>Скриншоты</strong><span>—</span></article><article><b aria-hidden="true">♡</b><strong>Обзоры</strong><span>—</span></article><article><b aria-hidden="true">◎</b><strong>Группы</strong><span>—</span></article></div></section>
          <section className="profile-panel profile-feed"><div className="profile-panel-title"><span>Последняя активность</span></div><p>Здесь будет отображаться история игр и публикаций пользователя.</p></section>
        </main>

        <aside className="steam-profile-sidebar">
          <section className="profile-side-card profile-online"><strong>Статус скрыт</strong><span>Онлайн-статус появится позже</span></section>
          <section className="profile-side-card"><h2>Награды профиля <span>—</span></h2><div className="profile-badges" aria-hidden="true"><i>↗</i><i>★</i><i>●</i><i>◆</i></div></section>
          <section className="profile-side-card profile-statistics"><h2>Статистика</h2><dl><dt>Активности</dt><dd>—</dd><dt>Игры</dt><dd>—</dd><dt>Обзоры</dt><dd>—</dd><dt>Скриншоты</dt><dd>—</dd><dt>Группы</dt><dd>—</dd></dl></section>
          <section className="profile-side-card profile-groups"><h2>Группы</h2><div><span aria-hidden="true">?</span><p><strong>Пока нет групп</strong><small>Сообщества появятся здесь позже</small></p></div></section>
        </aside>
      </div>

      <section className="profile-comments" aria-labelledby="profile-comments-title">
        <div className="profile-comments-heading"><div><h2 id="profile-comments-title">Комментарии</h2><span>Все комментарии ({comments?.length ?? 0})</span></div></div>
        <form className="profile-comment-composer" onSubmit={submitComment}>
          <div className="profile-comment-avatar" aria-hidden="true"><span>{viewer?.displayName.trim().slice(0, 1).toLocaleUpperCase('ru') || '?'}</span>{viewer?.avatarUrl && <img src={viewer.avatarUrl} alt="" onError={event => { event.currentTarget.hidden = true }} onLoad={event => { event.currentTarget.hidden = false }} />}</div>
          <input aria-label="Комментарий к профилю" placeholder={viewer ? 'Оставить комментарий' : 'Войди, чтобы оставить комментарий'} value={commentBody} onChange={event => setCommentBody(event.target.value)} maxLength={500} disabled={!viewer || commentBusy} required />
          <button type="submit" disabled={!viewer || !commentBody.trim() || commentBusy}>{commentBusy ? 'Отправляем…' : 'Отправить'}</button>
        </form>
        {!viewer && <a className="profile-comments-login" href={`#/login?returnTo=${encodeURIComponent(`/profiles/${profileId}`)}`}>Войти, чтобы написать комментарий</a>}
        {commentError && <p className="profile-comments-error" role="alert">{commentError}</p>}
        {comments === null && !commentError && <p className="profile-comments-empty" role="status">Загружаем комментарии…</p>}
        {comments?.length === 0 && <p className="profile-comments-empty">Пока нет комментариев</p>}
        {!!comments?.length && <div className="profile-comments-list">{comments.map(comment => <article key={comment.id}>
          <div className="profile-comment-avatar" aria-hidden="true"><span>{comment.authorName.trim().slice(0, 1).toLocaleUpperCase('ru') || '?'}</span>{comment.authorAvatarUrl && <img src={comment.authorAvatarUrl} alt="" onError={event => { event.currentTarget.hidden = true }} onLoad={event => { event.currentTarget.hidden = false }} />}</div>
          <div><header><a href={`#/profiles/${comment.authorId}`}>{comment.authorName}</a><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}</time></header><p>{comment.body}</p></div>
          {viewer && (viewer.id === comment.authorId || viewer.id === profileId || viewer.isModerator) && <button type="button" onClick={() => removeComment(comment.id)} disabled={commentBusy}>Удалить</button>}
        </article>)}</div>}
      </section>
    </div>
  </section>
}
