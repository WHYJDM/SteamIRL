# Проверка критериев Front-End и Back-End — 24 ноября 2026

## Область проверки

Этот отчёт относится к локальной инженерной проверке Front-End и Back-End, выполненной 24 ноября 2026 года. Production deployment был выполнен и отдельно проверен 25 ноября; см. [актуальный отчёт](production-deployment-verification-2026-11-25.md). Ни один из отчётов не означает, что завершены все BA Must stories, KPI/NFR или исследование пользователей. Актуальные границы BA остаются в [матрице соответствия](ba-traceability.md).

Проверка выполнена локально на исходниках рабочего каталога. Публикация текущих изменений в Git отложена владельцем; поэтому этот отчёт нельзя считать подтверждением того, что именно это состояние уже находится в публичном репозитории.

## Результат по критериям

| Критерий | Статус | Доказательство |
| --- | --- | --- |
| Front-End: SPA и современный bundler | Выполнен локально | React + TypeScript + Vite; production-сборка проходит |
| Front-End: architecture diagram, user flows, tech stack justification | Выполнен | [Front-End assessment](frontend-assessment.md) |
| Front-End: components, pages, API services | Выполнен | Модульная структура `src/SteamIRL.Web/src` |
| Front-End: validation, global errors, loading states | Выполнен | Формы, `GlobalErrorBoundary`, состояния запросов; детали в Front-End assessment |
| Front-End: unit и e2e tests | Выполнен локально | 5 файлов / 6 unit tests пяти компонентов; 2/2 Playwright e2e |
| Back-End: framework, database, ORM | Выполнен | ASP.NET Core, PostgreSQL, Entity Framework Core |
| Back-End: layered architecture и SOLID | Выполнен | Presentation/API, Domain/business rules, EF Core/data access; [Back-End assessment](backend-assessment.md) |
| Back-End: API description, global errors, structured logging | Выполнен | OpenAPI, Problem Details middleware, JSON logging |
| Back-End: unit tests и coverage не менее 70% | Выполнен локально | 102/102 unit tests; 100% line, 97,47% branch, 100% method coverage для `SteamIRL.Domain` |
| Back-End: production deployment для внешних пользователей | Выполнен 25 ноября | [Публичный URL и отдельная проверка](production-deployment-verification-2026-11-25.md) |

Локальный прогон 24 ноября подготовил код к публикации. Обязательный внешний production deployment, который на дату этого прогона отсутствовал, выполнен и проверен 25 ноября. Git-публикация текущего локального состояния остаётся отдельным действием по решению владельца.

## Автоматические проверки

Команды и результаты текущего прогона:

```powershell
# Требуется выделенная тестовая PostgreSQL БД, как описано в docs/development.md:
$env:STEAMIRL_TEST_DATABASE = 'Host=localhost;Port=...;Database=steamirl_test;Username=...;Password=<redacted>'
dotnet test SteamIRL.sln -c Release --no-restore
# SteamIRL.Domain.UnitTests: 102/102 passed
# SteamIRL.Api.IntegrationTests: 113/113 passed

dotnet test tests/SteamIRL.Domain.UnitTests/SteamIRL.Domain.UnitTests.csproj `
  -c Release --no-build --no-restore `
  /p:CollectCoverage=true `
  /p:CoverletOutput=TestResults/domain-coverage/coverage `
  /p:CoverletOutputFormat=cobertura `
  /p:Threshold=70 `
  /p:ThresholdType=line `
  '/p:Include=[SteamIRL.Domain]*'
# Line 100%; branch 97,47%; method 100%

Set-Location src/SteamIRL.Web
npm test
# 5 test files / 6 tests passed

npm run build
# Vite production build passed

npm run test:e2e
# 2/2 Playwright tests passed against the local container environment
```

Дополнительно проверены production-конфигурация, `GET /health/ready`, OpenAPI и наличие маршрута `/api/me/library`. Контейнерный CI smoke test теперь также требует этот маршрут. Web runtime использует отдельную ограниченную роль PostgreSQL; административная и migration-роли не используются приложением для обычных запросов.

`dotnet ef migrations has-pending-model-changes --project src/SteamIRL.Api --no-build` подтвердил, что модель соответствует последней миграции.

## Известные границы

- Production deployment появился 25 ноября; его ограничения и доказательства вынесены в [отдельный отчёт](production-deployment-verification-2026-11-25.md).
- Текущие локальные изменения ещё не опубликованы в Git по решению владельца.
- Автоматические browser/e2e проверки не являются человеческим usability-тестированием.
- Результаты coverage относятся к выделенному слою бизнес-логики `SteamIRL.Domain`, как описано в [Back-End assessment](backend-assessment.md).
