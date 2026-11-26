import { useEffect, useState } from 'react'
import { Access } from '../moderation/shared'
import { decideActivitySubmission, getActivitySubmissionQueue, getModeratedActivities, purgePublishedActivity, removePublishedActivity, restorePublishedActivity, type ActivitySubmission, type ActivitySubmissionState, type ModeratedActivity } from './api'
import './styles.css'

export function ActivityModerationPage() {
  return <Access moderator><ActivityModerationQueue /></Access>
}

export function ActivityCatalogueModerationPage() {
  return <Access moderator><ActivityCatalogue /></Access>
}

function ActivityCatalogue() {
  const [items, setItems] = useState<ModeratedActivity[]>([])
  const [warning, setWarning] = useState<{ id: string; action: 'remove' | 'purge'; step: 1 | 2 } | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController(); setError('')
    getModeratedActivities(controller.signal).then(setItems).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Не удалось загрузить каталог.') })
    return () => controller.abort()
  }, [attempt])
  function closeWarning() { setWarning(null); setReason(''); setError('') }
  async function remove(item: ModeratedActivity) {
    setBusy(item.id); setError('')
    try { await removePublishedActivity(item.id, reason); closeWarning(); setAttempt(value => value + 1) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Не удалось снять активность с публикации.') }
    finally { setBusy('') }
  }
  async function restore(item: ModeratedActivity) {
    if (!window.confirm(`Вернуть активность «${item.name}» в магазин?`)) return
    setBusy(item.id); setError('')
    try { await restorePublishedActivity(item.id); setAttempt(value => value + 1) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Не удалось восстановить активность.') }
    finally { setBusy('') }
  }
  async function purge(item: ModeratedActivity) {
    setBusy(item.id); setError('')
    try { await purgePublishedActivity(item.id, reason); closeWarning(); setAttempt(value => value + 1) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Не удалось полностью удалить активность.') }
    finally { setBusy('') }
  }
  return <section className="review-page activity-catalogue-moderation"><a className="back-link" href="#/moderation">← К модерации</a><p className="eyebrow">Опубликованный каталог</p><h1>Управление активностями</h1>
    <p className="notice">Удаление здесь мягкое: запись, авторство и история сохраняются. Активность исчезает из магазина, библиотеки и создания новых игр; действующие игры отменяются.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="activity-catalogue-list">{items.map(item => <article key={item.id} className={`${item.isRemoved ? 'removed' : ''}${warning?.id === item.id ? ' removal-open' : ''}`}>
      <div className="activity-moderation-banner">{item.bannerUrl && <img src={item.bannerUrl} alt="" />}</div>
      <div><p className="eyebrow">/{item.slug}{item.creatorName ? ` · ${item.creatorName}` : ''}</p><h2>{item.name}</h2><p>{item.description}</p>
        {item.isRemoved ? <><p className="activity-removal-record">Удалено {item.removedAt ? new Date(item.removedAt).toLocaleString('ru-RU') : ''}{item.removedByName ? ` · ${item.removedByName}` : ''}<br />{item.removalReason}</p><div className="activity-removed-actions"><button className="retry" disabled={busy === item.id} onClick={() => restore(item)}>Восстановить</button><button className="activity-purge-button" disabled={busy === item.id} onClick={() => { setWarning({ id: item.id, action: 'purge', step: 1 }); setError('') }}>ПОЛНОЕ УДАЛЕНИЕ</button></div></>
          : <button className="activity-danger-button" disabled={busy === item.id} onClick={() => { setWarning({ id: item.id, action: 'remove', step: 1 }); setError('') }}>Удалить активность</button>}
        {warning?.id === item.id && warning.action === 'remove' && warning.step === 1 && <div className="activity-removal-dialog" role="dialog" aria-labelledby={`activity-removal-warning-${item.id}`}><div><p className="eyebrow">Предупреждение 1 из 2</p><h2 id={`activity-removal-warning-${item.id}`}>Снять «{item.name}» с публикации?</h2><p>Карточка пропадёт из магазина и библиотек. Создание новых игр станет недоступно, а действующие игры этой активности будут отменены. История останется в базе.</p><div><button type="button" onClick={closeWarning}>Отмена</button><button className="activity-danger-button" type="button" onClick={() => setWarning({ id: item.id, action: 'remove', step: 2 })}>Я понимаю последствия</button></div></div></div>}
        {warning?.id === item.id && warning.action === 'remove' && warning.step === 2 && <div className="activity-removal-dialog" role="dialog" aria-labelledby={`activity-removal-confirm-${item.id}`}><form onSubmit={event => { event.preventDefault(); remove(item) }}><p className="eyebrow">Предупреждение 2 из 2</p><h2 id={`activity-removal-confirm-${item.id}`}>Последнее подтверждение</h2><label><span>Причина удаления</span><textarea required minLength={10} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></label><div><button type="button" onClick={closeWarning}>Отмена</button><button className="activity-danger-button" disabled={busy === item.id || reason.trim().length < 10}>Пометить удалённой</button></div></form></div>}
        {warning?.id === item.id && warning.action === 'purge' && warning.step === 1 && <div className="activity-removal-dialog permanent" role="dialog" aria-labelledby={`activity-purge-warning-${item.id}`}><div><p className="eyebrow">Необратимое действие · 1 из 2</p><h2 id={`activity-purge-warning-${item.id}`}>Полностью удалить «{item.name}»?</h2><p>Активность, связанные игры, участники, записи в библиотеках и связи с площадками будут физически удалены. Восстановить их после этого невозможно. Защищённые решения модерации сохранятся.</p><div><button type="button" onClick={closeWarning}>Отмена</button><button className="activity-purge-button" type="button" onClick={() => setWarning({ id: item.id, action: 'purge', step: 2 })}>Продолжить полное удаление</button></div></div></div>}
        {warning?.id === item.id && warning.action === 'purge' && warning.step === 2 && <div className="activity-removal-dialog permanent" role="dialog" aria-labelledby={`activity-purge-confirm-${item.id}`}><form onSubmit={event => { event.preventDefault(); purge(item) }}><p className="eyebrow">Необратимое действие · 2 из 2</p><h2 id={`activity-purge-confirm-${item.id}`}>Последнее подтверждение полного удаления</h2><label><span>Причина полного удаления</span><textarea required minLength={10} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></label><div><button type="button" onClick={closeWarning}>Отмена</button><button className="activity-purge-button" disabled={busy === item.id || reason.trim().length < 10}>{busy === item.id ? 'Удаляем…' : 'Удалить без возможности восстановления'}</button></div></form></div>}
      </div>
    </article>)}</div>
  </section>
}

function ActivityModerationQueue() {
  const [state, setState] = useState<ActivitySubmissionState>('Pending')
  const [items, setItems] = useState<ActivitySubmission[]>([])
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController(); setError('')
    getActivitySubmissionQueue(state, controller.signal).then(setItems).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Не удалось загрузить заявки.') })
    return () => controller.abort()
  }, [state, attempt])
  async function decide(item: ActivitySubmission, action: 'Approve' | 'Reject') {
    setBusy(item.id); setError('')
    try { await decideActivitySubmission(item.id, action, reasons[item.id] ?? ''); setAttempt(value => value + 1) }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Не удалось сохранить решение.') }
    finally { setBusy('') }
  }
  return <section className="review-page activity-moderation-page"><a className="back-link" href="#/moderation">← К модерации</a><p className="eyebrow">Проверка каталога</p><h1>Заявки активностей</h1>
    <div className="form-field"><label htmlFor="activity-submission-state">Статус</label><select id="activity-submission-state" value={state} onChange={event => setState(event.target.value as ActivitySubmissionState)}><option value="Pending">На модерации</option><option value="Approved">Одобрено</option><option value="Rejected">Отклонено</option></select></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {!items.length && <p className="notice">Заявок с таким статусом пока нет.</p>}
    <div className="activity-moderation-list">{items.map(item => <article key={item.id}>
      <div className="activity-moderation-banner">{item.bannerUrl && <img src={item.bannerUrl} alt="" />}</div>
      <div><p className="eyebrow">{item.category} · {item.authorName}</p><h2>{item.name}</h2><p>{item.description}</p><dl><dt>Ссылка</dt><dd>/activities/{item.slug}</dd><dt>Видео</dt><dd>{item.videoUrl ? <a href={item.videoUrl} target="_blank" rel="noreferrer">Открыть ↗</a> : 'Не указано'}</dd><dt>Фотографии</dt><dd>{item.photoUrls.length}</dd></dl>
        {item.state === 'Pending' && <><label className="activity-moderation-reason"><span>Обоснование решения</span><textarea minLength={10} maxLength={1000} value={reasons[item.id] ?? ''} onChange={event => setReasons(previous => ({ ...previous, [item.id]: event.target.value }))} /></label><div className="activity-moderation-actions"><button disabled={busy === item.id || (reasons[item.id]?.trim().length ?? 0) < 10} onClick={() => decide(item, 'Approve')}>Одобрить</button><button disabled={busy === item.id || (reasons[item.id]?.trim().length ?? 0) < 10} onClick={() => decide(item, 'Reject')}>Отклонить</button></div></>}
        {item.decision && <p className="notice">{item.decision.moderatorName}: {item.decision.reason}</p>}
      </div>
    </article>)}</div>
  </section>
}
