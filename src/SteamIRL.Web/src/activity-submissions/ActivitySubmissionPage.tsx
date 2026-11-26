import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../accounts/AuthContext'
import { getMyActivitySubmissions, submitActivity, type ActivitySubmission } from './api'
import './styles.css'

const labels: Record<ActivitySubmission['state'], string> = { Pending: 'На модерации', Approved: 'Одобрено', Rejected: 'Отклонено' }

export function ActivitySubmissionPage() {
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [photoUrls, setPhotoUrls] = useState(['', '', ''])
  const [items, setItems] = useState<ActivitySubmission[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<ActivitySubmission | null>(null)

  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    getMyActivitySubmissions(controller.signal).then(setItems).catch(() => undefined)
    return () => controller.abort()
  }, [user?.id])

  function changeName(value: string) {
    setName(value)
    if (!slug || slug === toSlug(name)) setSlug(toSlug(value))
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setCreated(null)
    try {
      const result = await submitActivity({ name, slug, category, description, bannerUrl, videoUrl, photoUrls: photoUrls.filter(Boolean) })
      setCreated(result); setItems(previous => [result, ...previous])
      setName(''); setSlug(''); setCategory(''); setDescription(''); setBannerUrl(''); setVideoUrl(''); setPhotoUrls(['', '', ''])
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Не удалось отправить заявку.') }
    finally { setBusy(false) }
  }

  if (!user) return <section className="activity-submission-page activity-submission-login"><p className="eyebrow">Каталог SteamIRL</p><h1>Предложить активность</h1><p>Войди в аккаунт, чтобы добавить новый вид спорта и отправить его на модерацию.</p><a className="primary-link" href="#/login?returnTo=%2Factivities%2Fnew">Войти</a></section>

  return <section className="activity-submission-page">
    <a className="back-link" href="#/store">← Вернуться в магазин</a>
    <div className="activity-submission-heading"><div><p className="eyebrow">Каталог SteamIRL</p><h1>Предложить активность</h1></div><p>После отправки заявка получит статус «На модерации». В магазине активность появится только после одобрения.</p></div>
    {created && <div className="activity-submission-success" role="status"><strong>Заявка отправлена</strong><span>{created.name} · На модерации</span></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <form className="activity-submission-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="activity-submission-grid">
          <label><span>Название</span><input required minLength={3} maxLength={120} value={name} onChange={event => changeName(event.target.value)} placeholder="Например, Бадминтон" /></label>
          <label><span>Категория</span><input required minLength={2} maxLength={80} value={category} onChange={event => setCategory(event.target.value)} placeholder="Командный спорт" /></label>
        </div>
        <label><span>Идентификатор в ссылке</span><input required minLength={3} maxLength={80} pattern="[a-z]+(?:-[a-z]+)*" value={slug} onChange={event => setSlug(event.target.value.toLowerCase())} placeholder="badminton" /><small>Только латинские буквы и дефисы.</small></label>
        <label><span>Описание</span><textarea required minLength={20} maxLength={2000} value={description} onChange={event => setDescription(event.target.value)} placeholder="Расскажи, как проходит активность и для кого она подходит." /></label>
        <div className="activity-submission-media">
          <h2>Медиаматериалы</h2><p>Пока файловое хранилище не подключено, добавь прямые HTTPS-ссылки. Все материалы проверит модератор.</p>
          <label><span>Баннер</span><input type="url" required pattern="https://.*" value={bannerUrl} onChange={event => setBannerUrl(event.target.value)} placeholder="https://example.com/banner.jpg" /></label>
          <label><span>Видео (необязательно)</span><input type="url" pattern="https://.*" value={videoUrl} onChange={event => setVideoUrl(event.target.value)} placeholder="https://example.com/video" /></label>
          {photoUrls.map((value, index) => <label key={index}><span>Фото {index + 1} (необязательно)</span><input type="url" pattern="https://.*" value={value} onChange={event => setPhotoUrls(previous => previous.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder="https://example.com/photo.jpg" /></label>)}
        </div>
        <div className="activity-submission-author"><span>Создатель и издатель</span><strong>{user.displayName}</strong><small>Профиль будет указан на странице активности после одобрения.</small></div>
        <button className="activity-submission-submit" type="submit">{busy ? 'Отправляем…' : 'Отправить на модерацию'}</button>
      </fieldset>
    </form>
    {items.length > 0 && <section className="activity-submission-history"><h2>Мои заявки</h2><ul>{items.map(item => <li key={item.id}><div><strong>{item.name}</strong><span>{item.category}</span></div><span className={`submission-state state-${item.state.toLowerCase()}`}>{labels[item.state]}</span>{item.decision && <p>{item.decision.reason}</p>}</li>)}</ul></section>}
  </section>
}

function toSlug(value: string) {
  return value.toLocaleLowerCase('ru').trim().replace(/[а-яё]/g, letter => transliteration[letter] ?? '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
}
const transliteration: Record<string, string> = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' }
