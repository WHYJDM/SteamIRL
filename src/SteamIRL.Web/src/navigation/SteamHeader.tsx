import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useAuth } from '../accounts/AuthContext'
import './styles.css'

export function SteamHeader({ route }: { route: string }) {
  const { user, error, retry, signOut } = useAuth()
  const [accountOpen, setAccountOpen] = useState(false)
  const [accountBusy, setAccountBusy] = useState(false)
  const [accountError, setAccountError] = useState('')
  const [moderationOpen, setModerationOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const moderationRef = useRef<HTMLDivElement>(null)
  const active = route === '/store' ? 'store'
    : route === '/' ? 'library'
      : route === '/sessions' ? 'sessions'
        : route === '/my-games' ? 'my-games'
          : route === '/contributions' ? 'contributions'
            : route === '/moderation' || route.startsWith('/moderation/') ? 'moderation'
              : route === '/me' ? 'profile' : ''
  const linkClass = (name: string) => active === name ? 'active' : undefined
  const accountStyle = { '--account-accent': user?.themeColor && /^#[0-9a-f]{6}$/i.test(user.themeColor) ? user.themeColor : '#d5f37c' } as CSSProperties

  useEffect(() => {
    if (!accountOpen && !moderationOpen) return
    const closeOutside = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false)
      if (!moderationRef.current?.contains(event.target as Node)) setModerationOpen(false)
    }
    const closeWithKeyboard = (event: KeyboardEvent) => { if (event.key === 'Escape') { setAccountOpen(false); setModerationOpen(false) } }
    window.addEventListener('mousedown', closeOutside); window.addEventListener('keydown', closeWithKeyboard)
    return () => { window.removeEventListener('mousedown', closeOutside); window.removeEventListener('keydown', closeWithKeyboard) }
  }, [accountOpen, moderationOpen])

  async function leaveAccount(destination: '/login' | '/store') {
    if (accountBusy) return
    setAccountBusy(true); setAccountError('')
    try { await signOut(); setAccountOpen(false); window.location.hash = destination }
    catch { setAccountError('Не удалось выйти. Попробуй ещё раз.') }
    finally { setAccountBusy(false) }
  }

  return <header className="steam-topbar">
    <a className="steam-wordmark" href="#/" aria-label="SteamIRL — библиотека"><span aria-hidden="true">↗</span> SteamIRL</a>
    <nav className="steam-primary-nav" aria-label="Основная навигация">
      <a className={linkClass('store')} href="#/store">МАГАЗИН</a>
      <a className={linkClass('library')} href="#/">БИБЛИОТЕКА</a>
      {user && <><a className={linkClass('my-games')} href="#/my-games">МОИ ИГРЫ</a>{user.isModerator && <div className="steam-moderation-nav" ref={moderationRef}><button className={linkClass('moderation')} type="button" aria-haspopup="menu" aria-expanded={moderationOpen} onClick={() => { setModerationOpen(value => !value); setAccountOpen(false) }}>МОДЕРАЦИЯ <span aria-hidden="true">▾</span></button>{moderationOpen && <div className="steam-moderation-menu" role="menu"><a role="menuitem" href="#/moderation" onClick={() => setModerationOpen(false)}>Площадки и жалобы</a><a role="menuitem" href="#/moderation/activities" onClick={() => setModerationOpen(false)}>Предложенные активности</a><a role="menuitem" href="#/moderation/catalogue" onClick={() => setModerationOpen(false)}>Управление активностями</a></div>}</div>}</>}
      {user && <a className={`steam-profile-nav-name${active === 'profile' ? ' active' : ''}`} href="#/me" title={`Открыть профиль ${user.displayName}`}>{user.displayName.toLocaleUpperCase('ru')}</a>}
    </nav>
    <div className="steam-account" ref={accountRef} style={accountStyle}>{error
      ? <button type="button" onClick={retry}>ПОВТОРИТЬ ВХОД</button>
      : user ? <><button className={`steam-account-profile${active === 'profile' ? ' active' : ''}`} type="button" aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => { setAccountOpen(value => !value); setModerationOpen(false); setAccountError('') }}><span className="steam-account-avatar" aria-hidden="true">{user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.displayName.trim().slice(0, 1).toLocaleUpperCase('ru')}</span><span className="steam-account-name">{user.displayName.toLocaleUpperCase('ru')}</span><span className="steam-account-caret" aria-hidden="true">▾</span></button>
        {accountOpen && <div className="steam-account-menu" role="menu">
          <a role="menuitem" href="#/me" onClick={() => setAccountOpen(false)}>Открыть мой профиль</a>
          <button role="menuitem" type="button" disabled={accountBusy} onClick={() => leaveAccount('/login')}>Войти в другой аккаунт</button>
          <button role="menuitem" type="button" disabled={accountBusy} onClick={() => leaveAccount('/store')}>Выйти из аккаунта</button>
          {accountError && <p role="alert">{accountError}</p>}
        </div>}</>
        : user === undefined ? <span role="status">Проверяем вход…</span>
          : <><a href="#/login">ВОЙТИ</a><a href="#/register">СОЗДАТЬ АККАУНТ</a></>}</div>
  </header>
}
