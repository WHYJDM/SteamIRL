# CI/CD — комплект для экспертной проверки

Дата актуализации: 5 декабря 2026 года.

Этот документ подготовлен как приложение к отдельному письму по критерию CI/CD. Новый workflow содержит registry publication и автоматический Railway deployment, но до commit/push и первого успешного run это локально реализованное, а не внешне подтверждённое доказательство. Текущий публичный Railway deployment работает независимо от этой новой цепочки.

## Данные проекта

- Студент: **Aliaksei Nikitsenkau (Алексей Никитенков)**.
- Тема: **Web Application for Discovering Sports Activities and Community-Based Sport Locations**.
- Русское название: **Веб-приложение для поиска спортивных активностей и пользовательских спортивных локаций**.
- Руководитель: **Oleksii Leunenko**.
- Репозиторий: [WHYJDM/SteamIRL](https://github.com/WHYJDM/SteamIRL).
- История изменений: [commits/main](https://github.com/WHYJDM/SteamIRL/commits/main/).
- Workflow: [.github/workflows/ci.yml](https://github.com/WHYJDM/SteamIRL/blob/main/.github/workflows/ci.yml).
- Все запуски: [GitHub Actions](https://github.com/WHYJDM/SteamIRL/actions).

Репозиторий публичный. Настоящие пароли, ключи и токены не должны храниться в Git. Pipeline генерирует временные credentials на время запуска, маскирует их в GitHub Actions и уничтожает тестовое окружение после проверки.

## Схема pipeline

```mermaid
flowchart TD
    Trigger[Push или pull request] --> Backend[backend job]
    Trigger --> Frontend[frontend job]

    Backend --> RepoCheck[Проверка tracked-файлов на credentials]
    Backend --> TestDb[Изолированный PostgreSQL 17]
    TestDb --> Dotnet[Restore → Build → Tests]
    Dotnet --> Coverage[Domain coverage gate ≥ 70%]
    Coverage --> BackendArtifact[backend-test-results]

    Frontend --> NpmCi[npm ci]
    NpmCi --> FrontTests[Vitest и Node tests]
    FrontTests --> FrontBuild[Vite production build]

    Backend --> Containers[containers job]
    Frontend --> Containers
    Containers --> Config[Production config и Caddy validation]
    Config --> Compose[Docker Compose build и up --wait]
    Compose --> Smoke[Health, OpenAPI, API и DB-role smoke checks]
    Smoke --> E2E[Playwright E2E]
    E2E --> E2EArtifact[frontend-e2e-report]
    E2E --> Cleanup[Compose down --volumes]
    Cleanup --> Publish[Publish API и web SHA images в GHCR]
    Cleanup --> Checks[GitHub checks завершены]
    Checks --> Deploy[Railway auto-deploy того же main commit]
    Deploy --> Production[Railway Production]
```

## Jobs и назначение

### `backend`

1. Checkout репозитория.
2. Проверка tracked-файлов на поддерживаемые сигнатуры credentials и запрещённые локальные данные.
3. Установка .NET 10.
4. Запуск PostgreSQL 17 с временным случайным паролем.
5. `dotnet restore` и Release build.
6. Полный набор .NET-тестов с TRX report.
7. Отдельный coverage gate для `SteamIRL.Domain`: line coverage не ниже 70%.
8. Публикация `backend-test-results` даже при падении job.
9. Удаление тестового PostgreSQL независимо от результата.

### `frontend`

1. Checkout и Node.js 24 с npm cache.
2. Воспроизводимая установка через `npm ci`.
3. Component/unit tests.
4. Vite production build.
5. Дополнительные Node tests для map/session logic.

### `containers`

Job начинается только после успешных `backend` и `frontend`.

1. Проверяет production configuration.
2. Валидирует Caddy TLS configuration.
3. Генерирует временные passwords для admin, migrator, runtime и reader roles.
4. Проверяет Compose configuration.
5. Собирает и запускает полный Compose stack с ожиданием healthchecks.
6. Проверяет readiness, OpenAPI, каталог, площадки, игры, закрытый moderation endpoint и ограниченность PostgreSQL runtime role.
7. Запускает Playwright E2E.
8. Публикует `frontend-e2e-report` даже при падении.
9. При ошибке выводит container logs.
10. Всегда удаляет временные containers и volumes.

## Environments и artifacts

| Среда | Назначение | Как создаётся |
| --- | --- | --- |
| Локальная Development | Разработка frontend/API и локальная PostgreSQL | Скрипты разработки или Docker Compose |
| GitHub Actions backend test | Unit/integration tests на изолированной PostgreSQL 17 | Временный container в `backend` job |
| GitHub Actions full-stack test | Production-like web/API/PostgreSQL stack | `docker compose up --build --wait` в `containers` job |
| GitHub Container Registry | Immutable API/web images | `publish-images` после успешных проверок в `main` |
| Railway Production | Публичное приложение | Railway GitHub integration; deploy `main` после успешных check suites |

| Artifact | Содержимое | Когда сохраняется |
| --- | --- | --- |
| `backend-test-results` | TRX results и Cobertura coverage | `if: always()` |
| `frontend-e2e-report` | Playwright report и test results | `if: always()` |

API и web Docker images публикуются в GHCR с immutable commit-SHA tag и удобным `latest` tag. Production delivery выполняется Railway GitHub integration и не требует передачи Railway token в workflow.

## Доказательства запусков

### Успешный запуск

- Полный run: [CI run №5 — success](https://github.com/WHYJDM/SteamIRL/actions/runs/45516858954), commit [`df2eafd`](https://github.com/WHYJDM/SteamIRL/commit/df2eafdc5b0fafbdddb8b6d07d87205668a15ea3).
- [Backend job](https://github.com/WHYJDM/SteamIRL/actions/runs/45516858954/job/138878403410): repository check, PostgreSQL, restore, build, tests, coverage gate и artifact прошли.
- [Frontend job](https://github.com/WHYJDM/SteamIRL/actions/runs/45516858954/job/138878403063): `npm ci`, tests и production build прошли.
- [Containers job](https://github.com/WHYJDM/SteamIRL/actions/runs/45516858954/job/138879020285): configuration, Compose build/start, smoke checks, Playwright E2E и cleanup прошли.

### Неуспешный запуск

- Полный run: [CI run №6 — failure](https://github.com/WHYJDM/SteamIRL/actions/runs/45842416774), commit [`3bdaaaf`](https://github.com/WHYJDM/SteamIRL/commit/3bdaaaf866683b7bcdcfb12740502c4036ae1b9f).
- [Backend job](https://github.com/WHYJDM/SteamIRL/actions/runs/45842416774/job/139987264392) прошёл полностью.
- [Frontend job](https://github.com/WHYJDM/SteamIRL/actions/runs/45842416774/job/139987266000) прошёл полностью.
- [Containers job](https://github.com/WHYJDM/SteamIRL/actions/runs/45842416774/job/139988150199) остановил общий run после ошибки на шаге `Run browser end-to-end tests`.
- После ошибки pipeline сохранил E2E artifact, вывел container logs и успешно выполнил cleanup.

Этот отрицательный запуск показывает, что ошибка E2E не игнорируется и итог workflow становится `failure`. Точная диагностика находится в логах и Playwright artifact самого GitHub Actions run; без этих данных нельзя приписывать падению неподтверждённую причину.

## Таблица соответствия критерию

| Заявлено в критерии | Где реализовано | Как проверить | Статус |
| --- | --- | --- | --- |
| Pipeline diagram и описание инструмента | Этот документ; `.github/workflows/ci.yml` | Открыть разделы выше и workflow | Выполнено |
| Автозапуск на push и pull request | `on: push`, `on: pull_request` | Открыть начало `ci.yml` и Actions history | Выполнено |
| Раздельные этапы checks/build/tests | `backend`, `frontend`, `containers` | Открыть jobs и новый workflow | Реализовано; Domain format gate добавлен, полный legacy format backlog не скрывается |
| Backend build и tests | `backend` job | Run №5 → backend | Выполнено |
| Frontend build и tests | `frontend` job | Run №5 → frontend | Выполнено |
| Integration/E2E | .NET integration tests и Playwright | Run №5 → backend/containers | Выполнено |
| Coverage quality gate | `Enforce 70% domain line coverage` | Run №5 → backend; скачать coverage artifact | Выполнено для Domain |
| Dependency cache | npm cache и явный NuGet cache | Открыть workflow | Реализовано локально; ожидает run |
| Artifacts | `backend-test-results`, `frontend-e2e-report` | Открыть завершённый run и artifacts | Выполнено для test reports |
| Docker build и полный stack | `docker compose up --build --wait` | Run №5 → containers | Выполнено |
| Проверка запуска после сборки | Health/OpenAPI/API/DB checks | Run №5 → containers, step 9 | Выполнено для CI environment |
| Ошибка останавливает pipeline | Job dependencies и обычные exit codes | Run №6 → failed E2E | Выполнено |
| Читаемые logs и test reports | GitHub logs, TRX/Cobertura/Playwright artifacts | Открыть runs №5 и №6 | Выполнено |
| Секреты не находятся в YAML/репозитории | `Check-Repository.ps1`; generated masked credentials | Открыть `ci.yml`; выполнить repository check | Выполнено в заявленной области проверки; ручной review остаётся обязательным |
| Static dependency/security audit в CI | `dotnet list package --vulnerable`; `npm audit` | Просмотреть workflow | Реализовано локально; ожидает run |
| Registry publication | `publish-images`, GHCR SHA/latest tags | Просмотреть workflow и Packages | Реализовано локально; Packages появятся после push/run |
| Автоматизированный deployment | Railway source `WHYJDM/SteamIRL`, `main`, `checkSuites=true` | Просмотреть Railway source settings и deployments | Настроено; ожидает первый push/run |
| Отмена deployment при failed build | Railway ожидает успешные GitHub check suites | Просмотреть Railway source settings | Настроено; ожидает первый push/run |
| Dev/Test/Production documentation | Этот документ и `docs/deployment.md` | Сверить таблицу environments | Выполнено; внешнее доказательство нового CD ещё не получено |

## Честная оценка текущего состояния

Цепочка теперь реализует полный технический путь CI/CD: GitHub checks/tests → production-like containers → GHCR publication; Railway GitHub integration после успешных check suites автоматически развёртывает тот же `main` commit. Railway token не хранится ни в репозитории, ни в GitHub Actions. Однако на момент этой записи изменения находятся только в рабочем дереве, поэтому завершённость нельзя доказывать старым run №5.

Для получения внешнего доказательства осталось:

1. Commit и push изменений в `main` с разрешения владельца.
2. Дождаться полностью успешного GitHub Actions run и автоматических Railway deployments.
3. Сохранить ссылку на run, GHCR SHA tags и Railway deployments того же commit.

Подробная проверка backend improvements: [backend-improvements-verification-2026-12-05.md](backend-improvements-verification-2026-12-05.md).

## Готовый текст письма

Тема:

```text
Diplom [CI/CD] Nikitsenkau Aliaksei
```

Текст:

```text
ФИО: Aliaksei Nikitsenkau (Алексей Никитенков)

Тема диплома: Web Application for Discovering Sports Activities and Community-Based Sport Locations
Русское название: Веб-приложение для поиска спортивных активностей и пользовательских спортивных локаций

Руководитель: Oleksii Leunenko

Публичный репозиторий:
https://github.com/WHYJDM/SteamIRL

Конфигурация pipeline:
https://github.com/WHYJDM/SteamIRL/blob/main/.github/workflows/ci.yml

История коммитов:
https://github.com/WHYJDM/SteamIRL/commits/main/

Успешный запуск нового pipeline с GHCR и Railway deployment:
<вставить URL полностью успешного run после публикации>

Неуспешный запуск pipeline:
https://github.com/WHYJDM/SteamIRL/actions/runs/45842416774

Описание pipeline и таблица соответствия критерию:
https://github.com/WHYJDM/SteamIRL/blob/main/docs/cicd-assessment.md

Публичное production-приложение:
https://web-production-2b534bee.up.railway.app
```

Ссылка на новый успешный run обязательна: старый run №5 подтверждает CI, но не подтверждает добавленные registry/CD jobs. Ссылка на документ начнёт работать только после commit и push.

## Связанные файлы

- [Учебная рубрика CI/CD](course-criteria/cicd.md)
- [Разработка и локальные проверки](development.md)
- [Production deployment](deployment.md)
- [Историческая проверка CI и изоляции тестовых БД](ci-verification.md)
- [Production deployment verification](production-deployment-verification-2026-11-25.md)
- [Backend improvements verification](backend-improvements-verification-2026-12-05.md)
- [.github/workflows/ci.yml](../.github/workflows/ci.yml)
- [.github/workflows/production-monitor.yml](../.github/workflows/production-monitor.yml)
