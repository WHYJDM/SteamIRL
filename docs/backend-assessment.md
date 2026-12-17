# Back-End: архитектура и проверка критерия

Рабочий конспект официальной учебной рубрики: [backend-criteria-reference.md](backend-criteria-reference.md). Перед изменением оценки соответствия сначала сверять актуальные критерии, затем приведённые ниже доказательства проекта.

Этот документ фиксирует текущее проверяемое состояние Back-End. Он не означает, что все BA Must-истории, KPI или NFR завершены. Предметные границы и незавершённые истории перечислены в [ba-traceability.md](ba-traceability.md).

## Стек

- ASP.NET Core 10 Minimal API — HTTP presentation и middleware pipeline.
- Entity Framework Core 10 с Npgsql — ORM и PostgreSQL data access.
- ASP.NET Core Identity — cookie-аутентификация и управление аккаунтами.
- PostgreSQL 17 — основное хранилище; обычный web-процесс использует отдельный ограниченный логин.
- xUnit и coverlet — integration/unit tests и измерение покрытия.
- JSON Console logger, `IExceptionHandler` и RFC 7807 Problem Details — структурированные журналы и единый контракт неожиданных ошибок.

ASP.NET Core выбран из-за типизированного серверного стека, встроенных Identity, DI, health checks и OpenAPI. EF Core сохраняет запросы и транзакции в коде приложения, но критичные ограничения дополнительно закреплены PostgreSQL constraints, locks и ролями. PostgreSQL выбран из-за транзакций, блокировок строк, ограничений и разделения ролей, необходимых для конкурентного вступления в игру и экспертной проверки БД.

## Слои и зависимости

```mermaid
flowchart LR
    Browser[React SPA / HTTP client]
    Presentation[Presentation\nMinimal API endpoints\nfilters and middleware]
    Application[Application orchestration\ncommands and queries]
    Domain[Domain\npure business rules\nno ASP.NET or EF dependency]
    Data[Data access\nEF Core DbContext\nIdentity stores]
    Database[(PostgreSQL)]

    Browser --> Presentation
    Presentation --> Application
    Application --> Domain
    Application --> Data
    Data --> Database
```

Физические границы:

- `src/SteamIRL.Api/Features/*/*Endpoints.cs` — presentation;
- `SessionCommands`, `SessionQueries`, moderation commands/reads — application orchestration;
- `src/SteamIRL.Domain` — независимые предметные правила;
- `src/SteamIRL.Api/Data` и EF configurations — data access.

`SteamIRL.Domain` не ссылается на API, ASP.NET Core или EF Core. API зависит от Domain, а не наоборот. Чистый слой содержит правила аккаунтов, игровых сессий, заявок/жалоб, idempotency, пагинации и географических границ. Команды координируют блокировки, запросы и сохранение; проверки существования записей и конкурентные PostgreSQL locks намеренно остаются в application/data boundary. Это позволяет проверять предметные решения без HTTP и PostgreSQL и не выдаёт завершение всех BA Must-историй.

## SOLID в текущей реализации

- Single responsibility: endpoints отвечают за HTTP, domain rules — за решения без ввода-вывода, DbContext — за persistence.
- Dependency inversion: чистый Domain не зависит от инфраструктуры; orchestration зависит от него через публичные типы и функции.
- Interface segregation применяется там, где есть заменяемая граница. Искусственный repository поверх `DbSet` не добавлен: EF Core уже предоставляет unit-of-work/query abstractions, а PostgreSQL-specific locks намеренно остаются в data/application boundary.
- Open/closed и Liskov не заявляются как автоматически выполненные только из-за DI; новые стратегии следует вводить через отдельные интерфейсы, когда появится реальная взаимозаменяемость.

## API, ошибки и журналы

После запуска OpenAPI JSON доступен по `GET /openapi/v1.json`; nginx проксирует тот же путь через общий web origin. Endpoint проверяется integration test и container smoke test.

Необработанные исключения проходят через `Infrastructure/ApiExceptionHandler.cs` и возвращаются как Problem Details с `traceId`. Ошибки сервера записываются через `ILogger` без текста исключения, поскольку сообщения PostgreSQL могут содержать введённые пользователем значения. В `Program.cs` включён JSON console provider. Ожидаемые предметные конфликты возвращаются командами как 4xx Problem Details и не маскируются под 500.

## Unit tests и coverage

Быстрая проверка чистой бизнес-логики:

```powershell
dotnet test tests/SteamIRL.Domain.UnitTests/SteamIRL.Domain.UnitTests.csproj -c Release
```

Проверка с обязательным порогом 70% line coverage:

```powershell
dotnet test tests/SteamIRL.Domain.UnitTests/SteamIRL.Domain.UnitTests.csproj -c Release `
  /p:CollectCoverage=true `
  /p:CoverletOutput=TestResults/domain-coverage/coverage `
  /p:CoverletOutputFormat=cobertura `
  /p:Threshold=70 `
  /p:ThresholdType=line `
  '/p:Include=[SteamIRL.Domain]*'
```

CI выполняет ту же проверку и сохраняет `coverage.cobertura.xml` как artifact. Порог относится к отдельной сборке `SteamIRL.Domain`, то есть к чистой бизнес-логике, а не искусственно смешивается с generated migrations, HTTP wiring и EF configurations. Integration tests отдельно проверяют API, PostgreSQL constraints, роли и конкурентные операции.

Локальная проверка 24 ноября 2026 года: **102 unit tests**, **100% line**, **97,47% branch**, **100% method coverage** для `SteamIRL.Domain`; полный отдельный прогон API — **113/113 integration tests**. В прогон входит проверка библиотеки аккаунта и её чтения под ограниченной runtime-ролью PostgreSQL. Это результат автоматизированной проверки кода, а не подтверждение BA KPI, нагрузки или человеческого usability-теста.

## Production deployment

25 ноября 2026 года приложение развёрнуто на Railway и доступно по [публичному URL](https://web-production-2b534bee.up.railway.app). Web, API и PostgreSQL имеют успешные deployment; внешний health check, OpenAPI, CSRF cookie и 2/2 Playwright e2e повторно проверены. API runtime использует ограниченный PostgreSQL login `steamirl_app`, а bootstrap/migrations выполняются отдельно. Полные доказательства и ограничения trial/free среды приведены в [отчёте deployment](production-deployment-verification-2026-11-25.md). Backup/restore, SLA и длительное эксплуатационное наблюдение не объявляются выполненными.

5 декабря в рабочем дереве добавлены GHCR publication и автоматический Railway deployment `main` после успешных GitHub checks, Prometheus `/metrics`, OpenTelemetry для ASP.NET Core/HTTP/Npgsql, trace/span correlation в JSON logs, 30-секундный cache публичного каталога с invalidation после модерации и scheduled health monitoring с GitHub issue alerts. Railway edge tracing включён и production повторно успешно развёрнут. Подробности приведены в [отчёте об улучшениях](backend-improvements-verification-2026-12-05.md). Новый автоматический CD нельзя считать внешне подтверждённым до commit/push и успешных GitHub/Railway runs.

## Статус требований

| Требование | Статус и доказательство |
| --- | --- |
| ASP.NET Core, database, ORM | Реализовано: ASP.NET Core 10, PostgreSQL 17, EF Core/Npgsql. |
| Layered architecture, SOLID | Реализованы направленные границы Presentation → Application → Domain/Data; Domain — отдельная независимая сборка. |
| OpenAPI, global errors, structured logging | Реализовано и проверяется integration/container tests: `/openapi/v1.json`, `ApiExceptionHandler`, JSON console logs. |
| Production deployment | Выполнено и проверено 25 ноября: [публичное приложение](https://web-production-2b534bee.up.railway.app), [отчёт](production-deployment-verification-2026-11-25.md). |
| Unit tests, ≥70% coverage | Реализовано: CI gate 70%; текущий локальный результат Domain — 100% line coverage. |
