import { useEffect, useState } from 'react'
import type { Activity } from '../api'
import { useAuth } from '../accounts/AuthContext'
import { addToMyLibrary, getMyLibrary } from '../library/api'
import basketballHero from '../library/assets/basketball-hero.png'
import volleyballHero from '../library/assets/volleyball-hero.png'

const demoCreatorId = 'eeee1111-1111-4111-8111-111111111111'

const heroBySlug: Record<string, string | undefined> = {
  basketball: basketballHero,
  volleyball: volleyballHero,
}

type MediaItem = {
  kind: 'video' | 'image'
  label: string
  image?: string
  variant: string
}

export function ActivityShowcase({ activity }: { activity: Activity }) {
  const { user } = useAuth()
  const [selectedMedia, setSelectedMedia] = useState(0)
  const [libraryState, setLibraryState] = useState<'idle' | 'checking' | 'adding' | 'added' | 'error'>('idle')
  const [libraryError, setLibraryError] = useState('')
  const [reviewDraft, setReviewDraft] = useState('')
  const [recommendation, setRecommendation] = useState<'yes' | 'no' | null>(null)
  const [reviewNotice, setReviewNotice] = useState('')
  const hero = activity.bannerUrl || heroBySlug[activity.slug]
  const submittedPhotos = activity.photoUrls ?? []
  const media: MediaItem[] = [
    { kind: 'video', label: 'Видео', image: hero, variant: activity.slug },
    { kind: 'image', label: 'Фото 1', image: submittedPhotos[0] || hero, variant: `${activity.slug}-detail` },
    { kind: 'image', label: 'Фото 2', image: submittedPhotos[1], variant: `${activity.slug}-court` },
    { kind: 'image', label: 'Фото 3', image: submittedPhotos[2], variant: `${activity.slug}-team` },
  ]
  const selected = media[selectedMedia]

  useEffect(() => {
    if (!user) { setLibraryState('idle'); return }
    const controller = new AbortController()
    setLibraryState('checking'); setLibraryError('')
    getMyLibrary(controller.signal)
      .then(items => setLibraryState(items.some(item => item.id === activity.id) ? 'added' : 'idle'))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) { setLibraryState('error'); setLibraryError(failure instanceof Error ? failure.message : 'Не удалось проверить библиотеку.') }
      })
    return () => controller.abort()
  }, [activity.id, user?.id])

  async function addToLibrary() {
    if (!user || libraryState === 'adding') return
    setLibraryState('adding'); setLibraryError('')
    try { await addToMyLibrary(activity.id); setLibraryState('added') }
    catch (failure) { setLibraryState('error'); setLibraryError(failure instanceof Error ? failure.message : 'Не удалось добавить активность.') }
  }

  return <section className="activity-showcase" aria-labelledby="activity-showcase-title">
    <nav className="activity-breadcrumbs" aria-label="Хлебные крошки"><a href="#/store">Магазин</a><span aria-hidden="true">›</span><span>{activity.name}</span></nav>
    <h1 id="activity-showcase-title">{activity.name}</h1>

    <div className="activity-showcase-grid">
      <div className="activity-media-column">
        <div className={`activity-media-stage activity-media-${selected.variant}`}>
          {selected.image && <img src={selected.image} alt="" />}
          <div className="activity-media-shade" />
          {selected.kind === 'video' && <span className="activity-media-play" aria-hidden="true">▶</span>}
        </div>

        <div className="activity-media-strip" aria-label="Медиаматериалы активности">
          {media.map((item, index) => <button key={`${item.label}-${index}`} className={index === selectedMedia ? 'active' : ''} type="button" onClick={() => setSelectedMedia(index)} aria-label={`Показать: ${item.label}`} aria-pressed={index === selectedMedia}>
            <span className={`activity-media-thumb activity-media-${item.variant}`}>{item.image && <img src={item.image} alt="" />}{item.kind === 'video' && <i aria-hidden="true">▶</i>}</span>
          </button>)}
        </div>

        <p className="activity-media-policy"><span aria-hidden="true">✓</span><strong>Правило публикации:</strong> видео, фотографии, баннер и описание автора должны появляться публично только после проверки модератором. Загрузка и очередь модерации пока не подключены.</p>
      </div>

      <aside className="activity-summary" aria-label="Сведения об активности">
        <div className={`activity-summary-banner activity-media-${activity.slug}`}>
          {hero && <img src={hero} alt="" />}
          <div className="activity-media-shade" />
          <strong>{activity.name}</strong>
        </div>
        <p className="activity-summary-description">{activity.description}</p>
        <div className="activity-summary-status"><span>Демо</span> Эти сведения пока не являются пользовательской публикацией.</div>
        <dl className="activity-summary-meta">
          <dt>Недавние обзоры</dt><dd>Нет опубликованных данных</dd>
          <dt>Создатель</dt><dd><a href={`#/profiles/${activity.creatorId ?? demoCreatorId}`}>{activity.creatorName ?? '[ДЕМО] Организатор'}</a></dd>
          <dt>Издатель</dt><dd><a href={`#/profiles/${activity.creatorId ?? demoCreatorId}`}>{activity.creatorName ?? '[ДЕМО] Организатор'}</a></dd>
        </dl>
        <p className="activity-creator-note">Временная демонстрационная привязка. Модель автора активности ещё не реализована.</p>
      </aside>
    </div>

    <div className="activity-showcase-actions">
      {!user ? <a className="activity-library-button" href={`#/login?returnTo=${encodeURIComponent(`/activities/${activity.slug}`)}`}>Добавить в библиотеку</a>
        : libraryState === 'added' ? <a className="activity-library-button added" href="#/">В библиотеке <span aria-hidden="true">✓</span></a>
          : <button className="activity-library-button" type="button" onClick={addToLibrary} disabled={libraryState === 'checking' || libraryState === 'adding'}>{libraryState === 'checking' ? 'Проверяем библиотеку…' : libraryState === 'adding' ? 'Добавляем…' : 'Добавить в библиотеку'}</button>}
      {libraryError && <p className="activity-library-error" role="alert">{libraryError}</p>}
    </div>

    <section className="activity-reviews" aria-labelledby="activity-reviews-title">
      <div className="activity-reviews-heading"><p className="eyebrow">Сообщество</p><h2 id="activity-reviews-title">Недавние обзоры</h2><p>Расскажи другим игрокам о своих впечатлениях.</p></div>
      <form className="activity-review-composer" onSubmit={event => { event.preventDefault(); setReviewNotice('Публикация и модерация обзоров пока не подключены. Введённый текст останется в форме.') }}>
        <div className="activity-review-intro"><h3>Написать обзор: {activity.name}</h3><p>Пожалуйста, пиши по существу и не добавляй личные данные других людей.</p></div>
        <div className="activity-review-editor">
          <div className="activity-review-avatar" aria-hidden="true">{user?.displayName.trim().charAt(0).toLocaleUpperCase('ru') || 'Г'}</div>
          <div className="activity-review-field">
            <label htmlFor={`activity-review-${activity.id}`}>Текст обзора</label>
            <textarea id={`activity-review-${activity.id}`} value={reviewDraft} onChange={event => { setReviewDraft(event.target.value); setReviewNotice('') }} maxLength={2000} disabled={!user} placeholder={user ? 'Что тебе понравилось или не понравилось?' : 'Войди в аккаунт, чтобы написать обзор'} />
            <span>{reviewDraft.length} / 2000</span>
          </div>
          <fieldset className="activity-review-options" disabled={!user}>
            <legend>Рекомендуешь эту активность?</legend>
            <div><button className={recommendation === 'yes' ? 'selected' : ''} type="button" aria-pressed={recommendation === 'yes'} onClick={() => setRecommendation('yes')}>👍 Да</button><button className={recommendation === 'no' ? 'selected' : ''} type="button" aria-pressed={recommendation === 'no'} onClick={() => setRecommendation('no')}>👎 Нет</button></div>
          </fieldset>
        </div>
        <div className="activity-review-footer">
          {!user ? <a href={`#/login?returnTo=${encodeURIComponent(`/activities/${activity.slug}`)}`}>Войти, чтобы написать обзор</a> : <span>Обзор станет публичным только после проверки модератором.</span>}
          <button type="submit" disabled={!user || reviewDraft.trim().length < 10 || recommendation === null}>Опубликовать</button>
        </div>
        {reviewNotice && <p className="activity-review-notice" role="status">{reviewNotice}</p>}
      </form>
    </section>
  </section>
}
