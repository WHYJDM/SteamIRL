# Containerization — комплект для экспертной проверки

Дата актуализации: 16 декабря 2026 года.

Этот документ подготовлен как приложение к отдельному письму по критерию Containerization. Он описывает проверяемую конфигурацию, фактические измерения и известные ограничения без завышения статуса.

## Данные проекта

- Студент: **Aliaksei Nikitsenkau (Алексей Никитенков)**.
- Тема: **Web Application for Discovering Sports Activities and Community-Based Sport Locations**.
- Русское название: **Веб-приложение для поиска спортивных активностей и пользовательских спортивных локаций**.
- Руководитель: **Oleksii Leunenko**.
- Публичный репозиторий: [WHYJDM/SteamIRL](https://github.com/WHYJDM/SteamIRL).
- История изменений: [commits/main](https://github.com/WHYJDM/SteamIRL/commits/main/).

Репозиторий публичный, поэтому GitHub-пользователь `id23cat` уже имеет доступ на чтение без отдельного приглашения. Настоящие пароли, ключи, `.env`, Data Protection keys и данные PostgreSQL в Git не хранятся.

## Основные файлы

- [API Dockerfile](../src/SteamIRL.Api/Dockerfile)
- [Web Dockerfile](../src/SteamIRL.Web/Dockerfile)
- [.dockerignore](../.dockerignore)
- [Локальный Compose](../compose.yaml)
- [Production Compose](../compose.production.yaml)
- [.env.example](../.env.example)
- [Production environment template](../deploy/production.env.example)
- [Caddy configuration](../deploy/Caddyfile)
- [Nginx configuration](../src/SteamIRL.Web/nginx.conf)
- [Инструкция разработки и запуска](development.md)
- [Production deployment](deployment.md)

## Быстрый воспроизводимый запуск

Нужны Docker Desktop или Docker Engine с Linux containers и Docker Compose v2.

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

Оба генератора используют системный CSPRNG, создают `.env` с четырьмя разными случайными паролями, не печатают их и отказываются перезаписывать существующий файл. После однократной генерации весь стенд запускается одной Compose-командой. Пустые поля `.env.example` намеренны: репозиторий не содержит общего пароля по умолчанию.

Проверка:

```powershell
docker compose ps -a
Invoke-WebRequest http://127.0.0.1:8088/health/ready -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:8088/openapi/v1.json -UseBasicParsing
```

Интерфейс открывается на `http://127.0.0.1:8088`. Обычная остановка сохраняет базу и ключи:

```powershell
docker compose down
```

`docker compose down --volumes` удаляет данные этого Compose-проекта и не должен применяться к рабочей среде без явного решения владельца.

## Контейнерная архитектура

```mermaid
flowchart LR
    Browser[Browser]

    subgraph app[Application network]
        Proxy[Caddy proxy\nproduction only\n80/443]
        Web[Web\nunprivileged nginx\ninternal 8080]
        API[API\nASP.NET Core\ninternal 8080]
    end

    subgraph data[Data network]
        Bootstrap[Bootstrap\none-shot]
        Migrate[Migrate\none-shot]
        Grants[Grant access\none-shot]
        DB[(PostgreSQL 17)]
    end

    Browser -->|production 80/443| Proxy
    Browser -->|local 127.0.0.1:8088| Web
    Proxy -->|8080| Web
    Web -->|8080 /api /health /openapi| API
    API -->|5432 restricted app login| DB
    Bootstrap -->|5432 admin bootstrap| DB
    Bootstrap --> Migrate --> Grants --> API

    DB --- PgVolume[(postgres-data)]
    API --- KeyVolume[(auth-keys)]
    Proxy --- CaddyData[(caddy-data/config)]
```

В локальном `compose.yaml` Caddy отсутствует, Web и PostgreSQL публикуются только на loopback. В `compose.production.yaml` наружу публикуется только Caddy; API и PostgreSQL не имеют host ports. Обе конфигурации разделяют `app` и `data` networks. Production-файл оставлен самостоятельным, а не override: он описывает другой внешний периметр (Caddy/TLS, публичные 80/443, Caddy volumes, отсутствие host ports у Web/PostgreSQL) и может быть развёрнут без неявного автоматического объединения с локальным `compose.yaml`.

## Описание images

| Image | Назначение | Build/runtime base | Причина выбора | Оптимизации | Измеренный размер |
| --- | --- | --- | --- | --- | --- |
| `steamirl-api:local` | API и одноразовые database-команды | Build: `mcr.microsoft.com/dotnet/sdk:10.0.405`; runtime: `mcr.microsoft.com/dotnet/aspnet:10.0.16` | SDK нужен только для restore/publish; patched ASP.NET runtime соответствует `net10.0` без компилятора | Multi-stage, ранний copy `.csproj` для restore cache, Release publish, no apt packages/cache, non-root `$APP_UID`; healthcheck использует собственную .NET-команду | **96,65 MiB** |
| `steamirl-web:latest` | React SPA и reverse proxy к API | Build: `node:24-alpine`; runtime: `nginxinc/nginx-unprivileged:stable-alpine` | Node 24 соответствует frontend toolchain; unprivileged nginx запускается без root | Multi-stage, `npm ci`, в runtime копируется только `dist` и nginx template, Alpine base | **28,19 MiB** |
| `postgres:17-alpine` | Транзакционная PostgreSQL | Официальный PostgreSQL 17 Alpine | Версия соответствует проекту, Alpine уменьшает image | Официальный специализированный image; persistent volume вынесен наружу | **106,03 MiB** |
| `caddy:2.10.2-alpine` | Production TLS termination и внешний reverse proxy | Официальный Caddy 2.10.2 Alpine | Автоматический TLS, HTTP/3, security headers и JSON access logs | Зафиксирована версия, Alpine base, конфигурация подключается read-only | **21,48 MiB** |

Размеры сняты командой `docker image inspect ... --format '{{.Size}}'` и переведены из bytes в MiB на Linux/amd64. API повторно собран и измерен 16 декабря 2026 года. `libgssapi-krb5-2` удалён: парольное подключение Npgsql его не использует, а healthcheck не требует внешней HTTP-утилиты.

## Описание containers

| Service | Роль | Порты | Volumes | Health/readiness | Restart и limits |
| --- | --- | --- | --- | --- | --- |
| `postgres` | Основная база | Local: `127.0.0.1:${POSTGRES_PORT}:5432`; production: без host port | `postgres-data` | `pg_isready` Docker healthcheck | `unless-stopped`; 0,50 CPU / 512 MiB |
| `bootstrap` | Создаёт разделённые DB roles и первоначальные grants | Нет | Нет | Успешное завершение one-shot process | Не перезапускается; 0,75 CPU / 512 MiB |
| `migrate` | Применяет EF Core migrations под migrator role | Нет | Нет | Запускается после успешного `bootstrap`, должен завершиться с code 0 | Не перезапускается; 0,75 CPU / 512 MiB |
| `grant-access` | Обновляет права runtime/reader после migrations | Нет | Нет | Запускается после успешного `migrate`, должен завершиться с code 0 | Не перезапускается; 0,75 CPU / 512 MiB |
| `api` | ASP.NET Core API под ограниченным PostgreSQL login | Только internal `8080` | `auth-keys:/app/keys` | Docker healthcheck вызывает readiness `/health/ready` | `unless-stopped`; 0,75 CPU / 512 MiB |
| `web` | Статическая SPA и proxy `/api`, `/health`, `/openapi` | Local: `127.0.0.1:${WEB_PORT}:8080`; production: internal `8080` | Нет | Local Compose проверяет API readiness через Web; image проверяет nginx `/` | `unless-stopped`; 0,25 CPU / 128 MiB |
| `proxy` | Production Caddy TLS proxy | `80/tcp`, `443/tcp`, `443/udp` | Read-only `Caddyfile`, `caddy-data`, `caddy-config` | Docker healthcheck проверяет локальный Caddy admin API | `unless-stopped`; 0,25 CPU / 128 MiB |

`bootstrap`, `migrate` и `grant-access` используют тот же API image, но выполняют отдельные команды. Это не fat container с параллельными процессами: каждый container запускает один процесс и завершается после своей операции.

## Переменные окружения

| Переменная | Назначение | Secret |
| --- | --- | --- |
| `POSTGRES_DB` | Имя основной базы | Нет |
| `POSTGRES_USER` | Bootstrap administrator PostgreSQL | Нет, но применяется только bootstrap/database container |
| `DATABASE_ROLE_PREFIX` | Префикс migrator/runtime/reader roles | Нет |
| `POSTGRES_PASSWORD` | Пароль bootstrap administrator | **Да** |
| `MIGRATOR_PASSWORD` | Пароль владельца migrations | **Да** |
| `APP_DATABASE_PASSWORD` | Пароль ограниченного runtime login | **Да** |
| `READER_PASSWORD` | Пароль ограниченной экспертной роли | **Да** |
| `POSTGRES_PORT` | Локальный loopback port PostgreSQL | Нет |
| `WEB_PORT` | Локальный loopback port Web | Нет |
| `IMAGE_TAG` | Версия production images | Нет |
| `APP_DOMAIN` | Публичное DNS-имя для Caddy | Нет |
| `ACME_EMAIL` | Адрес для ACME notices | Персональные данные; задаётся вне Git для реального окружения |
| `ConnectionStrings__Database` | Полное подключение конкретного DB role | Содержит password, формируется только в environment |
| `DatabaseRoles__Prefix` | Префикс создаваемых ролей | Нет |
| `DatabaseRoles__MigratorPassword` | Передача migrator password bootstrap-команде | **Да** |
| `DatabaseRoles__AppPassword` | Передача runtime password bootstrap-команде | **Да** |
| `DatabaseRoles__ReaderPassword` | Передача reader password bootstrap-команде | **Да** |
| `Authentication__AllowInsecureCookies` | Разрешение HTTP-cookie только для локальной разработки | Нет; production всегда `false` |
| `DataProtection__KeyPath` | Путь к persistent Data Protection keys | Нет |
| `ASPNETCORE_ENVIRONMENT` | ASP.NET Core environment | Нет |
| `ASPNETCORE_FORWARDEDHEADERS_ENABLED` | Обработка proxy headers | Нет |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Необязательный внутренний OTLP endpoint; пустое значение отключает экспорт traces | Может раскрывать адрес collector; credentials задаются отдельно вне Git |
| `API_HOST` | Internal nginx upstream | Нет |
| `NGINX_ENTRYPOINT_LOCAL_RESOLVERS` | Динамический resolver контейнерной сети | Нет |
| `NGINX_LOCAL_RESOLVERS` | Значение resolver, которое nginx-unprivileged entrypoint вычисляет внутри container | Нет; генерируется автоматически |
| `NGINX_ENVSUBST_FILTER` | Ограничивает подстановку nginx template двумя ожидаемыми переменными | Нет |

`.env.example` содержит пустые значения secrets. `scripts/New-LocalSecrets.ps1` и `scripts/new-local-secrets.sh` создают игнорируемый `.env`; production использует внешний `.env.production` или sealed variables. Настоящие значения нельзя копировать в README, логи или письмо эксперту.

## Networks и persistent data

### Local

- `app`: Web ↔ API.
- `data`: PostgreSQL и одноразовые database-команды; API подключён к обеим сетям.
- `postgres-data` сохраняет PostgreSQL.
- `auth-keys` сохраняет ASP.NET Core Data Protection keys.
- Web и PostgreSQL публикуются только на `127.0.0.1`.

### Production Compose

- `app`: Caddy ↔ Web ↔ API.
- `data`: PostgreSQL и database one-shot commands; API подключён к `app` и `data`.
- `postgres-data`: база.
- `auth-keys`: cookie encryption keys.
- `caddy-data` и `caddy-config`: ACME certificates и Caddy state.
- Caddyfile подключён read-only.

## Минимальные ресурсы

Рекомендуемый минимум для готовых runtime images небольшой демонстрационной установки:

- **2 CPU cores** (Compose ограничивает каждый отдельный сервис, а не резервирует сумму лимитов);
- **2 GiB RAM**;
- **2 GiB свободного диска** плюс место под PostgreSQL, uploads, backups и container logs.

Для локальной сборки всех images рекомендуется:

- **2 CPU cores**;
- **4 GiB RAM**;
- **5 GiB свободного диска** для images, BuildKit cache и volumes.

Это эксплуатационные рекомендации, а не доказанная граница нагрузки. Compose задаёт `cpus` и `mem_limit` для каждого сервиса; одноразовые database-сервисы выполняются последовательно и после успеха завершаются. Лимиты защищают хост, но не доказывают нагрузочный BA NFR; длительное наблюдение отдельно не подтверждено.

## Стратегия кэширования build layers

- API сначала копирует `global.json`, `Directory.Build.props` и project files, выполняет `dotnet restore`, и только затем копирует исходники. Изменение `.cs` не инвалидирует dependency layer.
- Web сначала копирует `package.json`/`package-lock.json` и выполняет `npm ci`; исходники копируются после dependency layer.
- Оба runtime stage получают только publish/dist output, поэтому SDK, Node и build cache не попадают в final images.
- GitHub Actions Buildx использует `cache-from: type=gha` и `cache-to: type=gha,mode=max` с отдельным scope для `steamirl-api` и `steamirl-web`; кэш одного image не смешивается с другим.
- `--no-cache` применяется только для контрольного измерения чистой сборки. Обычная локальная и CI-сборка сохраняет слои. Автоматическая очистка локального Docker cache намеренно не запускается: это потенциально затрагивает другие проекты; владелец выполняет `docker builder prune` вручную только при необходимости.

## Ответы по отказам и порядку запуска

- Если потерян только volume `auth-keys`, PostgreSQL-данные сохранятся, но старые auth/CSRF cookies больше нельзя будет расшифровать. API создаст новый key ring, пользователям потребуется войти заново. Поэтому volume резервируют вместе с эксплуатационным state и не удаляют через `down --volumes` без явного решения.
- В Compose API зависит от успешного завершения `grant-access`, которое зависит от `migrate`. При ошибке или прерывании migration цепочка останавливается и новый API не стартует; после устранения причины безопасный путь — повторить Compose-команду и проверить exit code/migration history. Миграции не выполняются runtime-login приложения.
- Если уже запущенный API-процесс остановится после успешной миграции, `restart: unless-stopped` поднимет его снова; readiness остаётся отрицательной, пока база недоступна. Для обновлений с несовместимой схемой всё равно нужен отдельный rollout plan — один Compose dependency graph сам по себе не доказывает zero-downtime migration.

## Фактические метрики

Среда измерения: Windows, Docker Desktop 4.75.0, Docker Engine 29.5.2, Linux/amd64. Исходные runtime-замеры выполнены 2 декабря; сборка, размеры images, healthchecks и limits повторно проверены 16 декабря 2026 года.

| Метрика | Результат | Метод и границы |
| --- | --- | --- |
| Чистая multi-stage сборка API + Web | **примерно 48–59 секунд** | Два запуска `docker compose build --no-cache api web`; base blobs уже присутствовали локально, поэтому это не время первого скачивания из registry |
| API final image | **96,65 MiB** | `docker image inspect steamirl-api:local`; patched 10.0.16 runtime, встроенный healthcheck, без apt packages |
| Web final image | **28,19 MiB** | `docker image inspect steamirl-web:latest` |
| PostgreSQL image | **106,03 MiB** | `docker image inspect postgres:17-alpine` |
| Caddy image | **21,48 MiB** | `docker image inspect caddy:2.10.2-alpine` |
| Cold start нового Compose stack | **примерно 55 секунд** | Новые named volumes, готовые images, `up -d --no-build --wait`; после запуска Web и PostgreSQL были healthy, `/health/ready` вернул HTTP 200 |
| Idle PostgreSQL RAM | **31,46 MiB** | Один `docker stats --no-stream`, без нагрузки |
| Idle API RAM | **101,6 MiB** | Один `docker stats --no-stream`, без нагрузки |
| Idle Web RAM | **15,31 MiB** | Один `docker stats --no-stream`, без нагрузки |
| Проверка health/limits | **PostgreSQL, API и Web healthy; one-shot services exited 0** | `docker compose up -d --wait`, `docker compose ps -a`, `docker inspect`; NanoCpus/Memory соответствуют Compose limits |
| Production Caddy healthcheck | **healthy** | Одноразовый `caddy:2.10.2-alpine` с production Caddyfile; проверен admin endpoint без публикации host ports |
| Публичные HTTP routes | **`/`, live/ready, OpenAPI — 200; `/metrics` — 404** | `Invoke-WebRequest` через Web на `127.0.0.1:8088`; Prometheus endpoint оставлен только внутри API network |
| NuGet security audit | **уязвимых direct/transitive packages не найдено** | `dotnet list SteamIRL.sln package --vulnerable --include-transitive`, 16 декабря 2026 года |

Перед/после оптимизации нельзя честно сравнить как два application images: дооптимизационный image не был сохранён и измерен. Наличие multi-stage builds и малых final images подтверждено, но для отдельной метрики «до → после» потребуется воспроизводимый baseline Dockerfile или сохранённый исторический image. Его нельзя подменять размером SDK base image.

Измерительный stack использовал отдельное имя `steamirl-metrics` и отдельные порты/volumes. После замеров проверено: временных containers — 0, временных volumes — 0. Основные project images не удалялись.

## Таблица соответствия критерию

| Заявлено в критерии | Где реализовано | Как проверить | Статус |
| --- | --- | --- | --- |
| Dockerfile для каждого собственного сервиса | `src/SteamIRL.Api/Dockerfile`, `src/SteamIRL.Web/Dockerfile` | Открыть файлы, выполнить Compose build | Выполнено |
| `.dockerignore` | `.dockerignore` | Проверить исключение `.git`, secrets, build/test artifacts | Выполнено |
| `docker-compose.yml` | `compose.yaml`, дополнительно `compose.production.yaml` | `docker compose config --quiet` | Выполнено; имя файла — поддерживаемое Compose Specification `compose.yaml` |
| `.env.example` | `.env.example`, `deploy/production.env.example` | Проверить отсутствие реальных secrets | Выполнено |
| Multi-stage builds | Оба Dockerfile | Просмотреть stages и build logs | Выполнено |
| Non-root runtime | API `USER $APP_UID`; Web unprivileged nginx | `docker image inspect`, Dockerfiles | Выполнено |
| Версионирование images | .NET SDK 10.0.405/runtime 10.0.16, Node 24, PostgreSQL 17, Caddy 2.10.2; `IMAGE_TAG` | Проверить Dockerfiles/production Compose | Частично: API base tags и Caddy зафиксированы точно; Node/nginx/PostgreSQL остаются major/stable tags, digest pinning отсутствует |
| Persistent data | `postgres-data`, `auth-keys`, Caddy volumes | `docker volume ls`, Compose files | Выполнено |
| Изолированные networks | Local и production `app`/`data` | Выполнить `docker compose config` для обоих файлов | Выполнено |
| Environment-based configuration | Compose interpolation и environment variables | Проверить templates и config | Выполнено |
| Описание images/containers/env | Этот документ | Сверить таблицы выше | Выполнено |
| Архитектурная схема | Этот документ | Отобразить Mermaid diagram | Выполнено |
| Минимальные CPU/RAM | Этот документ | Сверить рекомендации и ограничения | Выполнено как документированная рекомендация |
| Reasonable image sizes | Метрики выше | Повторить `docker image inspect` | Выполнено: API 96,65 MiB, Web 28,19 MiB |
| Healthchecks | PostgreSQL, API, Web и production Caddy | Проверить Dockerfiles, Compose и `/health/ready` | Выполнено для долгоживущих containers; one-shot services проверяются exit code 0 |
| Restart policies | PostgreSQL/API/Web локально; PostgreSQL/API/Web/Caddy production | Проверить `restart: unless-stopped` | Выполнено для long-running services; one-shot services намеренно не перезапускаются |
| Resource limits | `cpus` и `mem_limit` в обоих Compose-файлах | Проверить `docker compose config` и `docker stats` | Выполнено в конфигурации; поведение под нагрузкой не измерено |
| Structured logs | API JSON console; Caddy JSON stdout; nginx/container stdout | Проверить configuration и logs | Выполнено частично; централизованное хранилище не настроено |
| Secrets management | `.env` ignored, templates, external Railway variables | Выполнить repository check | Выполнено для repo; Docker Secrets/Vault не используются |
| Метрики build/size/cold start | Этот документ | Повторить команды измерения | Выполнено для текущих final images; нет исторического размера «до оптимизации» |
| Monitoring | API экспортирует Prometheus metrics и поддерживает OTLP traces | Проверить `Program.cs`; `/metrics` намеренно не проксируется публичным nginx | Частично: интеграции есть, централизованный collector/dashboard не развёрнут |

## Готовый текст письма

Тема:

```text
Diplom [Containerization] Nikitsenkau Aliaksei
```

Текст:

```text
ФИО: Aliaksei Nikitsenkau (Алексей Никитенков)

Тема диплома: Web Application for Discovering Sports Activities and Community-Based Sport Locations
Русское название: Веб-приложение для поиска спортивных активностей и пользовательских спортивных локаций

Руководитель: Oleksii Leunenko

Публичный репозиторий:
https://github.com/WHYJDM/SteamIRL

История коммитов:
https://github.com/WHYJDM/SteamIRL/commits/main/

Dockerfiles:
https://github.com/WHYJDM/SteamIRL/tree/main/src

Docker Compose:
https://github.com/WHYJDM/SteamIRL/blob/main/compose.yaml
https://github.com/WHYJDM/SteamIRL/blob/main/compose.production.yaml

Инструкция запуска и таблица соответствия критерию:
https://github.com/WHYJDM/SteamIRL/blob/main/docs/containerization-assessment.md
```

Последняя ссылка начнёт работать после commit и push этого документа.

## Известные задачи перед заявлением высокой оценки

Healthchecks и CPU/RAM limits добавлены и фактически проверены 16 декабря 2026 года. Уязвимый `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.5 обновлён до patched 10.0.16; Docker restore снова проходит с `TreatWarningsAsErrors`, без подавления `NU1902`.

1. Зафиксировать base images более строго версиями или digest с процессом обновления.
2. Настроить централизованные metrics/logging при необходимости высокой оценки.
3. Создать воспроизводимый и безопасный baseline для честной метрики image size до/после оптимизации.

## Связанные материалы

- [Учебная рубрика Containerization](course-criteria/containerization.md)
- [Разработка и запуск](development.md)
- [Production deployment](deployment.md)
- [Production deployment verification](production-deployment-verification-2026-11-25.md)
- [Проверка repository contents](../scripts/Check-Repository.ps1)
