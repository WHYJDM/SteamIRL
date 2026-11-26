interface PlayActivity {
  id: string
  slug: string
  name: string
  description: string
}

export function PlayActivityPage({ activity }: { activity: PlayActivity }) {
  return <section className="play-activity-page" aria-labelledby="play-activity-title">
    <a className="back-link" href="#/">← В библиотеку</a>
    <p className="eyebrow">Запуск активности</p>
    <h1 id="play-activity-title">Играть в {activity.name}</h1>
    <p className="play-activity-intro">{activity.description}</p>
    <div className="play-activity-actions">
      <a className="play-action-card quick" href={`#/quick-play/${activity.slug}`}>
        <span className="play-action-icon" aria-hidden="true">⚡</span>
        <span><strong>Быстрая игра</strong><small>Найти игру, в которой прямо сейчас не хватает участников.</small></span>
        <span aria-hidden="true">→</span>
      </a>
      <a className="play-action-card create" href={`#/sessions/new?activity=${encodeURIComponent(activity.slug)}&activityId=${encodeURIComponent(activity.id)}`}>
        <span className="play-action-icon" aria-hidden="true">＋</span>
        <span><strong>Создать игру</strong><small>Выбрать площадку, время и собрать свою компанию.</small></span>
        <span aria-hidden="true">→</span>
      </a>
    </div>
  </section>
}
