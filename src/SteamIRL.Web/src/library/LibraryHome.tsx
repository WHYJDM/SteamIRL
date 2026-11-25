import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../accounts/AuthContext'
import { getMyLibrary } from './api'
import type { LibraryActivity } from './api'
import basketballHero from './assets/basketball-hero.png'
import volleyballHero from './assets/volleyball-hero.png'
import './styles.css'

type LibraryState =
  | { status: 'idle' | 'loading'; games: LibraryActivity[] }
  | { status: 'ready'; games: LibraryActivity[] }
  | { status: 'error'; games: LibraryActivity[]; message: string }

const icons: Record<string, string> = { volleyball: '◒', basketball: '◉', football: '⬡', 'table-tennis': '◓' }
const heroImages: Record<string, string> = { volleyball: volleyballHero, basketball: basketballHero }

function GamePanel({ game }: { game: LibraryActivity }) {
  const hero = heroImages[game.slug] ?? volleyballHero
  const futureActions = ['Сообщество', 'Обсуждения', 'Руководства', 'Мастерская', 'Поддержка']
  return <article className="library-game-page" aria-labelledby="selected-game-title">
    <section className="game-hero">
      <img src={hero} alt="" />
      <div className="game-hero-shade" />
      <div className="game-hero-copy">
        <span className="game-owned-label">В твоей библиотеке</span>
        <h1 id="selected-game-title">{game.name}</h1>
        <p>{game.description}</p>
      </div>
    </section>

    <section className="game-command-bar" aria-label={`Действия для ${game.name}`}>
      <a className="game-play-button" href={`#/activities/${game.slug}`}><span aria-hidden="true">▶</span> ИГРАТЬ</a>
      <dl className="game-library-stats">
        <div><dt>ПОСЛЕДНИЙ ЗАПУСК</dt><dd>Ещё не запускали</dd></div>
        <div><dt>ВЫ ИГРАЛИ</dt><dd>Статистика позже</dd></div>
        <div><dt>ДОСТИЖЕНИЯ</dt><dd>Появятся позже</dd></div>
      </dl>
      <div className="game-icon-actions" aria-label="Дополнительные действия">
        <button type="button" title="Настройки игры появятся позже" aria-label="Настройки">⚙</button>
        <button type="button" title="Информация об игре" aria-label="Информация">ⓘ</button>
        <button type="button" title="Избранное появится позже" aria-label="Добавить в избранное">♡</button>
      </div>
    </section>

    <nav className="game-section-nav" aria-label="Разделы игры">
      <a href={`#/activities/${game.slug}`}>Страница игры</a>
      <a href="#/sessions">Найти игры</a>
      <a href="#/my-games">Мои игры</a>
      {futureActions.map(action => <button key={action} type="button" title="Этот раздел появится позже">{action}</button>)}
    </nav>

    <div className="game-library-content">
      <section className="game-next-step">
        <p className="eyebrow">Следующая игра</p>
        <h2>Найди площадку и команду</h2>
        <p>Открой карту {game.name.toLocaleLowerCase('ru')}, выбери место и присоединись к игре или создай свою.</p>
        <a href={`#/activities/${game.slug}`}>Выбрать площадку <span aria-hidden="true">↗</span></a>
      </section>

      <aside className="game-friends-panel" aria-labelledby="friends-title">
        <div><p className="eyebrow">Социальная игра</p><h2 id="friends-title">Играющие друзья</h2></div>
        <div className="friends-placeholder"><span aria-hidden="true">☺</span><div><strong>Пока нет данных</strong><p>Друзья и их история игр появятся после реализации социального сценария.</p></div></div>
        <button type="button" title="Друзья появятся позже">Управлять друзьями</button>
      </aside>
    </div>
  </article>
}

export function LibraryHome() {
  const { user, error: authError, retry: retryAuth } = useAuth()
  const [state, setState] = useState<LibraryState>({ status: 'idle', games: [] })
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)

  useEffect(() => {
    if (!user) { setState({ status: 'idle', games: [] }); return }
    const controller = new AbortController()
    setState(previous => ({ status: 'loading', games: previous.games }))
    getMyLibrary(controller.signal)
      .then(games => setState({ status: 'ready', games }))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setState(previous => ({ status: 'error', games: previous.games,
          message: failure instanceof Error ? failure.message : 'Не удалось загрузить библиотеку.' }))
      })
    return () => controller.abort()
  }, [user?.id, attempt])

  const filtered = useMemo(() => state.games.filter(game => game.name.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))), [state.games, query])
  const selectedGame = state.games.find(game => game.slug === selectedSlug) ?? state.games[0]

  return <div className="steam-library">
    <a className="library-skip" href="#library-list">Перейти к списку игр</a>
    <header className="steam-topbar">
      <a className="steam-wordmark" href="#/" aria-label="SteamIRL — библиотека"><span aria-hidden="true">↗</span> SteamIRL</a>
      <nav aria-label="Основная навигация">
        <span className="future-nav" title="Магазин появится позже">МАГАЗИН</span>
        <a className="active" href="#/">БИБЛИОТЕКА</a>
        <a href="#/sessions">ИГРЫ</a>
      </nav>
      <div className="steam-account">{user
        ? <a href="#/me">{user.displayName}</a>
        : user === undefined ? <span role="status">Проверяем вход…</span>
          : <><a href="#/login">ВОЙТИ</a><a href="#/register">СОЗДАТЬ АККАУНТ</a></>}</div>
    </header>

    <div className="library-workspace">
      <aside className="library-sidebar" aria-label="Библиотека игр">
        <div className="library-sidebar-title"><strong>Библиотека</strong><span aria-hidden="true">▦</span></div>
        <div className="library-filter"><span>Игры</span><span aria-hidden="true">⌄</span></div>
        <label className="library-search"><span className="sr-only">Поиск в библиотеке</span><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Поиск" /></label>

        <div id="library-list" className="library-list" tabIndex={-1}>
          {authError && <div className="library-message" role="alert"><p>{authError}</p><button onClick={retryAuth}>Повторить</button></div>}
          {!authError && user === undefined && <p className="library-message" role="status">Загружаем аккаунт…</p>}
          {!authError && user === null && <div className="library-message"><p>Войди, чтобы увидеть игры своей библиотеки.</p><a href="#/login">Войти</a></div>}
          {user && <>
            <div className="library-count"><span aria-hidden="true">−</span> В БИБЛИОТЕКЕ — {state.games.length}</div>
            {state.status === 'loading' && state.games.length === 0 && <p className="library-message" role="status">Загружаем игры…</p>}
            {state.status === 'error' && <div className="library-message" role="alert"><p>{state.message}</p><button onClick={() => setAttempt(value => value + 1)}>Повторить</button></div>}
            {state.status === 'ready' && state.games.length === 0 && <p className="library-message">Библиотека пока пуста.</p>}
            <ul>{filtered.map(game => <li key={game.id}><button type="button" aria-pressed={selectedGame?.id === game.id} onClick={() => setSelectedSlug(game.slug)}><span className={`library-game-icon game-${game.slug}`} aria-hidden="true">{icons[game.slug] ?? '◎'}</span><span>{game.name}</span></button></li>)}</ul>
            {state.games.length > 0 && filtered.length === 0 && <p className="library-message">По этому запросу игр нет.</p>}
          </>}
        </div>
      </aside>
      <main className="library-empty-stage" aria-label="Область выбранной игры">{selectedGame && <GamePanel game={selectedGame} />}</main>
    </div>
  </div>
}
