# SteamIRL

> Backend update (5 December 2026): the working tree adds GHCR image publication, gated Railway CD, OpenTelemetry/Prometheus observability, bounded catalogue caching and scheduled production alerting. The existing Railway URL is already online; the new automated delivery chain becomes externally verifiable after commit/push and successful GitHub/Railway runs. See [the verification report](docs/backend-improvements-verification-2026-12-05.md).

Дипломный проект: веб-приложение для поиска спортивных активностей и пользовательских спортивных локаций.

Публичный репозиторий: [WHYJDM/SteamIRL](https://github.com/WHYJDM/SteamIRL). Развёрнутое приложение: [SteamIRL на Railway](https://web-production-2b534bee.up.railway.app). Workflow GitHub Actions настроен на сборку, тесты и проверку контейнерного запуска; текущий Railway deployment выполнен отдельно из локального рабочего каталога. Фактический результат последнего CI-запуска следует проверять во вкладке Actions.

Академические исходные DOCX хранятся у автора локально и не входят в текущий набор отслеживаемых файлов. Публичные границы требований и их фактическая реализация зафиксированы в [матрице соответствия BA](docs/ba-traceability.md) и [критериях проверки](docs/assessment-requirements.md). Реализованы аккаунты и профили, библиотека аккаунта с панелью выбранной игры, каталог активностей, площадки с картой и списком, создание и поиск игр, участие, управление своей игрой и личная история. Добавлены предложения площадок, исправления, жалобы и модерация с аудитом решений.

## Запуск

Клонировать репозиторий, сгенерировать локальные секреты (файл не попадёт в Git), затем при запущенном Docker Engine выполнить. Windows PowerShell:

```powershell
git clone https://github.com/WHYJDM/SteamIRL.git
Set-Location SteamIRL
powershell -NoProfile -File scripts/New-LocalSecrets.ps1
docker compose up --build --wait --wait-timeout 180
```

Linux/macOS:

```sh
git clone https://github.com/WHYJDM/SteamIRL.git
cd SteamIRL
sh scripts/new-local-secrets.sh
docker compose up --build --wait --wait-timeout 180
```

После однократного создания `.env` весь стенд, включая PostgreSQL, миграции, API и Web, запускается одной командой `docker compose up --build --wait --wait-timeout 180`. Пример не содержит паролей по умолчанию: оба скрипта создают отдельные криптографически случайные значения и не перезаписывают существующий `.env`.

Интерфейс: [http://localhost:8088](http://localhost:8088).

[Подробная инструкция](docs/development.md) описывает локальную разработку, миграции, тесты и диагностику.

Web-процесс использует отдельного ограниченного пользователя PostgreSQL. Bootstrap администратора, миграции и выдача прав выполняются отдельными одноразовыми сервисами.

## UX-спецификация

[PDF, 24 страницы](docs/ux/SteamIRL-UX-Specification.pdf) · [Интерактивный прототип](docs/ux/prototype/index.html) · [Состав и проверка UX-комплекта](docs/ux/README.md).

Три сценария по BA, реальные экраны с ошибками, стиль и библиотека компонентов, навигация, P1/прото-персоны, план тестирования и доступность. UX-01…06 реализованы в интерфейсе и покрыты отдельной автоматической browser-проверкой; исторические снимки в PDF явно датированы и не подменяют текущее состояние. Тест с людьми ещё не проведён, а автоматические проверки не выдаются за его результат. [Критерии БД и UX сохранены для следующей проверки](docs/assessment-requirements.md).

## Database assessment

Start with the [assessment checklist](docs/expert-checklist.md) for the PostgreSQL 17 and EF Core database. It includes a demonstration sequence, local setup instructions and links to the evidence.

- [Data dictionary](docs/data-dictionary.md), [logical schema](docs/logical-schema.md) and [3NF analysis, transactions and indexes](docs/normalization.md).
- [EF Core migrations](src/SteamIRL.Api/Data/Migrations), [idempotent DDL](database/schema.sql) and [reference seed](database/seed-reference.sql).
- [Access roles, masking and secrets](docs/database-security.md), [application permissions](database/verify-access.sql) and [reporting queries](database/expert-queries.sql).
- [Verification results and reproducible SQL](docs/database-assessment-verification.md), [test database isolation](docs/ci-verification.md) and [publication security audit](docs/publication-security-audit.md).
- [BA traceability and outstanding requirements](docs/ba-traceability.md).

Use `--seed-demo` with a dedicated local `_demo` database for the demonstration. These synthetic accounts and games are excluded from usage metrics. The web service connects as the restricted application role.

The public Git repository is the primary source. The earlier local review bundle is a fallback for restricted environments and can be rebuilt with `powershell -NoProfile -File scripts/Save-LocalReviewBundle.ps1`.

## Другие материалы проверки

[Модерация и исторические результаты проверки](docs/moderation-verification.md): зафиксированный на дату отчёта прогон, сценарии в Edge и назначение модератора. Текущее количество интеграционных тестов — 113; актуальный результат запуска указывается отдельно от исторического отчёта.

[Повторная проверка интерфейса](docs/browser-verification.md): девять браузерных наборов, кнопки и формы, одновременные действия в двух окнах и исправление устаревшего выбора активности.

[Ручная приёмка Front-End и Back-End от 22 ноября](docs/manual-acceptance-2026-11-22.md): связный маршрут двух синтетических пользователей, визуальная проверка desktop/mobile, OpenAPI, Problem Details, роли БД, JSON-логи и production-конфигурация.

[Проверка критериев Front-End и Back-End от 24 ноября](docs/assessment-verification-2026-11-24.md): результаты unit, integration, coverage, build и локального e2e. [Проверка production deployment от 25 ноября](docs/production-deployment-verification-2026-11-25.md): внешний URL, статусы сервисов и повторный внешний e2e.

[Комплект для проверки CI/CD](docs/cicd-assessment.md): описание pipeline, схема, environments, artifacts, ссылки на успешный и неуспешный GitHub Actions runs, таблица соответствия критерию и шаблон отдельного письма эксперту.

### Как использовать комплект CI/CD

1. Открыть [cicd-assessment.md](docs/cicd-assessment.md) и проверить таблицу соответствия: пункты со статусом «частично» или «не выполнено» нельзя представлять эксперту как готовые.
2. Перед отправкой письма убедиться во вкладке [GitHub Actions](https://github.com/WHYJDM/SteamIRL/actions), что указанные runs и их artifacts всё ещё доступны. В комплекте сохранены ссылки на успешный run №5 и неуспешный run №6.
3. Закоммитить и отправить сам документ в `main`; только после этого публичная ссылка `https://github.com/WHYJDM/SteamIRL/blob/main/docs/cicd-assessment.md` начнёт работать.
4. Скопировать из раздела «Готовый текст письма» тему и содержимое. Одно письмо отправляется только по критерию CI/CD; другие критерии оформляются отдельными письмами.
5. Приложить ссылки на репозиторий, историю коммитов, workflow, успешный и неуспешный runs и этот документ. Настоящие secrets, `.env`, ключи и токены не прикладывать и не коммитить.
6. Если pipeline или доказательства изменились, сначала обновить документ и ссылки, затем повторно проверить diff и выполнить `powershell -NoProfile -File scripts/Check-Repository.ps1`.

### Как использовать комплект Containerization

1. Открыть [containerization-assessment.md](docs/containerization-assessment.md) и проверить таблицу соответствия. Не выдавать пункты «частично» и «не выполнено» за закрытые требования высокой оценки.
2. Повторить быстрый запуск из документа на чистом Compose project и проверить `docker compose ps`, `/health/ready` и OpenAPI.
3. Перед письмом закоммитить и отправить документ в `main`, чтобы публичная ссылка на него заработала.
4. Скопировать готовую тему и текст отдельного письма `Diplom [Containerization] Nikitsenkau Aliaksei`.
5. Приложить ссылки на репозиторий, историю, оба Dockerfile, Compose-файлы и документ с таблицей. Репозиторий публичный, поэтому `id23cat` уже имеет read access.
6. Не прикладывать и не коммитить `.env`, пароли, токены, Data Protection keys, PostgreSQL volumes или `.local`.
7. После изменения Dockerfiles/Compose повторить метрики и обновить дату, размеры и время в документе; результаты нельзя переносить из старого image без проверки.

[Игры и результаты проверки](docs/sessions-verification.md).

[Проверка площадок и их связей](docs/locations-verification.md). [Источники начальных данных](docs/location-sources.md).

[Результаты проверки аккаунтов](docs/accounts-verification.md): 17 интеграционных тестов и проверка пользовательских сценариев в Edge.

## Документация

Подготовленные материалы для начала разработки:

- [Модель данных и ER-диаграмма](docs/data-model.md) — сущности, связи, статусы, конкурентное вступление и расширение до MVP.
- [План первого этапа](docs/first-stage-plan.md) — последовательность работ, предварительный API, связь с пользовательскими историями и условия завершения.

Первый этап: выбрать активность, найти площадку, создать игру и присоединиться. Основной стек проекта: React, ASP.NET Core, Entity Framework Core, PostgreSQL, Docker Compose и GitHub Actions.

## Проверка Back-End

[Архитектура, обоснование стека, OpenAPI, обработка ошибок и coverage](docs/backend-assessment.md) описывают реализацию нового Back-End критерия и точные команды проверки. Чистые правила accounts, sessions, moderation и общих request/location constraints находятся в `src/SteamIRL.Domain`, unit tests — в `tests/SteamIRL.Domain.UnitTests`; CI отклоняет результат ниже 70% line coverage этого слоя. OpenAPI после запуска доступен по [http://localhost:8088/openapi/v1.json](http://localhost:8088/openapi/v1.json).

Production deployment доступен по [публичному URL](https://web-production-2b534bee.up.railway.app); проверка и известные ограничения зафиксированы в [отчёте от 25 ноября](docs/production-deployment-verification-2026-11-25.md), а порядок эксплуатации — в [инструкции deployment](docs/deployment.md).

## Проверка Front-End

[Архитектура, user flows, обоснование стека и команды тестирования](docs/frontend-assessment.md) описывают реализацию Front-End критерия. React/Vite SPA разделена на pages, components, hooks и typed API services; формы имеют validation/loading/error states, а верхнеуровневый `GlobalErrorBoundary` даёт единый экран восстановления.

Локально проходят 6 unit tests пяти ключевых компонентов и production-сборка. Два Playwright e2e запускаются CI поверх полного контейнерного стенда: каталог → площадки и регистрация синтетического пользователя → профиль. 25 ноября оба сценария также прошли против [публичного Railway deployment](https://web-production-2b534bee.up.railway.app).
