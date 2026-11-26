import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { SteamHeader } from '../navigation/SteamHeader'
import { useAuth } from '../accounts/AuthContext'
import basketballHero from '../library/assets/basketball-hero.png'
import volleyballHero from '../library/assets/volleyball-hero.png'
import type { Activity } from '../api'
import { getStoreEvent, updateStoreEvent, type StoreEvent } from './api'
import './styles.css'

type StoreSport = {
  slug: string
  name: string
  description: string
  symbol: string
  image?: string
  available?: boolean
}

const sportPresentation: Record<string, { symbol: string; image?: string }> = {
  volleyball: { symbol: '◒', image: volleyballHero },
  basketball: { symbol: '◉', image: basketballHero },
  football: { symbol: '⬡' },
  'table-tennis': { symbol: '◓' },
}

const defaultEvent: StoreEvent = {
  kicker: 'Ближайшее событие',
  title: 'Тут будет ближайшее большое событие — например, Олимпийские игры',
  description: 'Позже здесь появятся даты, тематические активности и быстрый переход к играм события.',
  imageUrl: '', updatedAt: '',
}

export function StorePage({ activities = [] }: { activities?: Activity[] }) {
  const { user } = useAuth()
  const [storeEvent, setStoreEvent] = useState(defaultEvent)
  const [eventImageDraft, setEventImageDraft] = useState('')
  const [eventEditing, setEventEditing] = useState(false)
  const [eventBusy, setEventBusy] = useState(false)
  const [eventError, setEventError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    getStoreEvent(controller.signal).then(event => { setStoreEvent(event); setEventImageDraft(event.imageUrl) }).catch(() => undefined)
    return () => controller.abort()
  }, [])
  const sports = useMemo(() => [...activities]
    .sort((left, right) => (Date.parse(right.publishedAt ?? '') || 0) - (Date.parse(left.publishedAt ?? '') || 0))
    .map(activity => {
      const presentation = sportPresentation[activity.slug]
      return {
        slug: activity.slug, name: activity.name, description: activity.description, symbol: presentation?.symbol ?? '◉',
        image: activity.bannerUrl || presentation?.image, available: true,
      }
    }), [activities])
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const coverflowRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru')
    return normalized ? sports.filter(sport => sport.name.toLocaleLowerCase('ru').includes(normalized)) : sports
  }, [query, sports])
  const featured = useMemo(() => sports.slice(0, 6), [sports])
  const filteredFeatured = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru')
    return normalized ? featured.filter(sport => sport.name.toLocaleLowerCase('ru').includes(normalized)) : featured
  }, [featured, query])

  const safeIndex = filteredFeatured.length === 0 ? 0 : activeIndex % filteredFeatured.length
  const activeSport = filteredFeatured[safeIndex]

  function move(direction: number) {
    if (filteredFeatured.length > 0) {
      resetAllTilts()
      setActiveIndex(index => (index + direction + filteredFeatured.length) % filteredFeatured.length)
    }
  }

  function selectSport(index: number) {
    resetAllTilts()
    setActiveIndex(index)
  }

  function resetAllTilts() {
    coverflowRef.current?.querySelectorAll<HTMLElement>('.coverflow-card-tilt').forEach(tiltLayer => {
      tiltLayer.style.setProperty('--tilt-x', '0deg')
      tiltLayer.style.setProperty('--tilt-y', '0deg')
    })
  }

  function updateTilt(event: ReactPointerEvent<HTMLElement>, card: HTMLElement, rotationFactor: number) {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
    const tiltLayer = card.querySelector<HTMLElement>('.coverflow-card-tilt')
    if (!tiltLayer) return
    const rect = card.getBoundingClientRect()
    const horizontal = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2))
    const vertical = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2))
    tiltLayer.style.setProperty('--tilt-x', `${vertical * rotationFactor}deg`)
    tiltLayer.style.setProperty('--tilt-y', `${horizontal * -rotationFactor}deg`)
  }

  function resetTilt(card: HTMLElement | null) {
    const tiltLayer = card?.querySelector<HTMLElement>('.coverflow-card-tilt')
    tiltLayer?.style.setProperty('--tilt-x', '0deg')
    tiltLayer?.style.setProperty('--tilt-y', '0deg')
  }

  function sideCard(event: ReactPointerEvent<HTMLElement>, position: 'previous' | 'next') {
    return event.currentTarget.parentElement?.querySelector<HTMLElement>(`.coverflow-${position}`) ?? null
  }

  async function saveEvent(event: FormEvent) {
    event.preventDefault(); setEventBusy(true); setEventError('')
    try {
      const saved = await updateStoreEvent(eventImageDraft)
      setStoreEvent(saved); setEventImageDraft(saved.imageUrl); setEventEditing(false)
    } catch (failure) { setEventError(failure instanceof Error ? failure.message : 'Не удалось сохранить баннер.') }
    finally { setEventBusy(false) }
  }

  return <div className="sport-store">
    <a className="library-skip" href="#store-content">Перейти к содержимому магазина</a>
    <SteamHeader route="/store" />

    <main id="store-content" className="store-content" tabIndex={-1}>
      <div className="store-tools">
        <label className="store-search">
          <span className="sr-only">Поиск по магазину</span>
          <span aria-hidden="true">⌕</span>
          <input type="search" value={query} onChange={event => { setQuery(event.target.value); setActiveIndex(0) }} placeholder="Поиск по магазину" />
        </label>
        <nav aria-label="Разделы магазина">
          <a href="#popular">Популярное</a>
          <a href="#all-games">Все игры</a>
          <button type="button" title="Фильтры появятся позже">Категории <span aria-hidden="true">⌄</span></button>
          <button type="button" title="Подборки появятся позже">Подборки <span aria-hidden="true">⌄</span></button>
        </nav>
      </div>

      <section className="store-event" aria-label="Баннер ближайшего события">
        {storeEvent.imageUrl && <img className="store-event-image" src={storeEvent.imageUrl} alt="" onError={event => { event.currentTarget.hidden = true }} />}
        <div className="event-orbit event-orbit-one" aria-hidden="true" />
        <div className="event-orbit event-orbit-two" aria-hidden="true" />
        {user?.isModerator && <button className="store-event-edit" type="button" aria-label="Редактировать баннер события" title="Редактировать баннер" onClick={() => { setEventImageDraft(storeEvent.imageUrl); setEventError(''); setEventEditing(true) }}>✎</button>}
        {eventEditing && <div className="store-event-editor" role="dialog" aria-labelledby="store-event-editor-title"><form onSubmit={saveEvent}>
          <h2 id="store-event-editor-title">Изменить фотографию баннера</h2>
          {eventError && <p className="form-error" role="alert">{eventError}</p>}
          <label><span>HTTPS-ссылка на фотографию</span><input type="url" placeholder="https://example.com/event.jpg" value={eventImageDraft} onChange={event => setEventImageDraft(event.target.value)} /></label>
          <div><button type="button" onClick={() => setEventEditing(false)}>Отмена</button><button className="store-event-save" disabled={eventBusy}>{eventBusy ? 'Сохраняем…' : 'Сохранить фотографию'}</button></div>
        </form></div>}
      </section>

      <section id="popular" className="store-popular" aria-labelledby="popular-title">
        <div className="store-section-heading">
          <div><p>Выбор для следующей игры</p><h2 id="popular-title">Популярное и рекомендуемое</h2></div>
          <a className="store-submit-activity" href="#/activities/new">Добавить активность <span aria-hidden="true">↗</span></a>
        </div>

        {filteredFeatured.length === 0 ? <div className="store-empty" role="status">В рекомендуемых карточках по этому запросу ничего нет.</div> : activeSport && <div ref={coverflowRef} className="sport-coverflow" aria-roledescription="карусель" aria-label="Виды спорта">
          <div className="coverflow-stage">
            {filteredFeatured.map((sport, index) => {
              const offset = getCircularOffset(index, safeIndex, filteredFeatured.length)
              const position = offset === 0 ? 'active' : offset === -1 ? 'previous' : offset === 1 ? 'next' : offset < 0 ? 'hidden-previous' : 'hidden-next'
              const nearby = Math.abs(offset) <= 1
              const selectable = nearby && offset !== 0
              return <article
                key={sport.slug}
                className={`coverflow-card coverflow-${position}`}
                aria-hidden={!nearby}
                aria-label={selectable ? `Показать: ${sport.name}` : undefined}
                role={selectable ? 'button' : undefined}
                tabIndex={selectable ? 0 : undefined}
                onClick={selectable ? () => selectSport(index) : undefined}
                onPointerMove={offset === 0 ? event => updateTilt(event, event.currentTarget, 8) : undefined}
                onPointerLeave={offset === 0 ? event => resetTilt(event.currentTarget) : undefined}
                onKeyDown={selectable ? event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    selectSport(index)
                  }
                } : undefined}
              >
                <div className="coverflow-card-tilt">
                  <div className={`coverflow-card-visual sport-visual-${sport.slug}`}>
                    {sport.image && <img src={sport.image} alt="" onError={event => { event.currentTarget.hidden = true }} />}
                    <div className="coverflow-card-shade" />
                    <span className="coverflow-card-symbol" aria-hidden="true">{sport.symbol}</span>
                  </div>
                  <div className="coverflow-card-copy">
                    <p>SteamIRL sport</p>
                    <h3>{sport.name}</h3>
                    <span>{sport.description}</span>
                  </div>
                  {offset === 0 && (sport.available
                    ? <a className="coverflow-card-action" href={`#/activities/${sport.slug}`}>Открыть активность</a>
                    : <button className="coverflow-card-action" type="button" title="Этот вид спорта появится позже">Скоро в SteamIRL</button>)}
                </div>
              </article>
            })}
            {filteredFeatured.length > 1 && <>
              <button className="coverflow-card-hit coverflow-card-hit-previous" type="button" onClick={() => move(-1)} onPointerMove={event => { const card = sideCard(event, 'previous'); if (card) updateTilt(event, card, 2.5) }} onPointerLeave={event => resetTilt(sideCard(event, 'previous'))} aria-label="Показать предыдущую карточку" />
              <button className="coverflow-card-hit coverflow-card-hit-next" type="button" onClick={() => move(1)} onPointerMove={event => { const card = sideCard(event, 'next'); if (card) updateTilt(event, card, 2.5) }} onPointerLeave={event => resetTilt(sideCard(event, 'next'))} aria-label="Показать следующую карточку" />
            </>}
          </div>

          <button className="coverflow-arrow coverflow-arrow-previous" type="button" onClick={() => move(-1)} aria-label="Предыдущий вид спорта" disabled={filteredFeatured.length < 2}><span aria-hidden="true">‹</span></button>
          <button className="coverflow-arrow coverflow-arrow-next" type="button" onClick={() => move(1)} aria-label="Следующий вид спорта" disabled={filteredFeatured.length < 2}><span aria-hidden="true">›</span></button>

          <div className="coverflow-dots" aria-label="Выбор карточки">
            {filteredFeatured.map((sport, index) => <button key={sport.slug} className={index === safeIndex ? 'active' : ''} type="button" onClick={() => selectSport(index)} aria-label={`Показать: ${sport.name}`} aria-current={index === safeIndex ? 'true' : undefined} />)}
          </div>
        </div>}
      </section>

      <section id="all-games" className="store-all-games" aria-labelledby="all-games-title">
        <div className="store-section-heading">
          <div><p>Полный каталог SteamIRL</p><h2 id="all-games-title">Все игры</h2></div>
          <span className="store-games-count">{filtered.length}</span>
        </div>
        {filtered.length > 0 && <div className="store-games-grid">{filtered.map(sport => <AllGamesCard key={sport.slug} sport={sport} />)}</div>}
      </section>
    </main>
  </div>
}

function AllGamesCard({ sport }: { sport: StoreSport }) {
  const visual = <>
    <span className={`store-game-card-visual sport-visual-${sport.slug}`}>
      {sport.image && <img src={sport.image} alt="" onError={event => { event.currentTarget.hidden = true }} />}
      <span className="coverflow-card-shade" />
      <span className="store-game-card-symbol" aria-hidden="true">{sport.symbol}</span>
    </span>
    <span className="store-game-card-content"><small>SteamIRL sport</small><strong>{sport.name}</strong><span>{sport.description}</span></span>
    <span className="store-game-card-status">{sport.available ? 'Открыть активность ↗' : 'Скоро в SteamIRL'}</span>
  </>
  return sport.available
    ? <a className="store-game-card" href={`#/activities/${sport.slug}`}>{visual}</a>
    : <article className="store-game-card store-game-card-unavailable">{visual}</article>
}

function getCircularOffset(index: number, activeIndex: number, length: number) {
  let offset = index - activeIndex
  if (offset > length / 2) offset -= length
  if (offset < -length / 2) offset += length
  return offset
}
