# Проверка production deployment — 25 ноября 2026

Публичное приложение: [https://web-production-2b534bee.up.railway.app](https://web-production-2b534bee.up.railway.app).

Этот отчёт подтверждает только доступность и техническую проверку текущего Railway deployment. Он не означает выполнение всех BA Must stories, KPI/NFR, SLA, backup/restore или человеческого usability-тестирования. Актуальные предметные границы перечислены в [матрице BA](ba-traceability.md).

## Конфигурация

- Railway project `SteamIRL`, environment `production`.
- Три сервиса: `web`, `api` и приватный PostgreSQL `Postgres-v7px`.
- Публичный трафик приходит только в `web`; nginx проксирует API по приватной сети Railway.
- Обычный API runtime подключается к PostgreSQL отдельным ограниченным логином `steamirl_app`. Bootstrap, migrations и выдача прав выполняются до запуска отдельными подключениями; их секреты хранятся как sealed Railway variables и не находятся в Git.
- Последние проверенные deployment: Web `730ff8a8-1de2-4079-9762-d2f2e5db1f8a`, API `dcf1ffc2-e0f5-4790-ac41-c9d7994bdcff`, PostgreSQL `7fe3fd28-5584-4f4d-ae49-5c313058bce3`. Все имели статус `SUCCESS`, работающие экземпляры — `RUNNING`.

## Проверка из внешней сети

25 ноября 2026 года подтверждены:

- `GET /` — `200`;
- `GET /health/ready` — `200`;
- `GET /openapi/v1.json` — `200`;
- `GET /api/activities` — `200`;
- `GET /api/auth/csrf` — `200`; cookie содержит `Secure`, `HttpOnly` и `SameSite=Strict`;
- OpenAPI содержит `/api/me/library` и `/api/sessions`;
- анонимный запрос к moderation API возвращает `401`;
- Playwright: **2/2 passed** — каталог ведёт к начальным волейбольным площадкам; явно синтетический пользователь регистрируется и открывает приватный профиль.

После перезапуска API повторно получены `200` от `/health/ready` и `/api/auth/csrf`, а затем повторно пройдены оба внешних e2e-сценария. Это проверяет обновление приватного адреса API через динамический DNS nginx.

## Известные границы

- Railway environment использует trial/free resources; этот разовый прогон не подтверждает SLA или BA NFR по длительной доступности и производительности.
- На текущем тарифе постоянный volume используется PostgreSQL. Data Protection keys API эфемерны, поэтому после redeploy API уже выданные login cookies могут стать недействительными; новая регистрация/авторизация продолжает работать. Для гарантии сохранения сессий между redeploy требуется отдельное постоянное хранилище ключей.
- Deployment выполнен Railway CLI из текущего локального рабочего каталога. Эти локальные изменения ещё не отправлены в публичный Git-репозиторий по решению владельца.
- Backup/restore и длительное эксплуатационное наблюдение этим отчётом не подтверждаются.
