# Front-End: архитектура и проверка критерия

Дата актуальной проверки: 24 ноября 2026 года. Этот документ подтверждает инженерные требования Front-End, но не означает выполнение всех BA Must stories, KPI или NFR из `BA_Nikitsenkau_Aliaksei 2.docx`.

## Стек и обоснование

- **React 19 + TypeScript 6**: компонентная модель, строгие типы DTO и форм, доступная экосистема тестирования.
- **Vite 8**: быстрый dev server и production bundling без отдельной ручной Webpack-конфигурации.
- **Vitest + React Testing Library**: тесты наблюдаемого поведения компонентов в jsdom, совместимая с Vite трансформация.
- **Playwright**: браузерная проверка настоящего собранного приложения, ASP.NET Core API и PostgreSQL.
- **CSS без UI framework**: небольшой объём интерфейса, контролируемые токены и отсутствие лишнего runtime-кода.

## Архитектура

```mermaid
flowchart LR
    U[Пользователь] --> R[Hash routing / App]
    R --> P[Pages: library, accounts, locations, sessions, moderation]
    P --> C[Reusable components and hooks]
    P --> S[Typed API services]
    C --> S
    S -->|JSON / Problem Details| A[ASP.NET Core API]
    A --> D[(PostgreSQL)]
    E[GlobalErrorBoundary] -. защищает .-> R
```

`src/SteamIRL.Web/src/App.tsx` отвечает за SPA-маршрутизацию и композицию страниц. Каталоги `library`, `accounts`, `locations`, `sessions`, `moderation` содержат страницы и предметные компоненты; файлы `api.ts` в них — типизированные сервисы HTTP-вызовов; hooks управляют повторной загрузкой и командами. `AuthContext` хранит состояние текущего пользователя.

## Основные пользовательские потоки

```mermaid
flowchart TD
    H[Библиотека аккаунта] --> P[Панель выбранной игры]
    P --> L[Список и карта площадок]
    L --> LD[Карточка площадки]
    LD --> N[Создание игры]
    N --> V{Пользователь вошёл?}
    V -->|нет| A[Вход / регистрация]
    A --> N
    V -->|да| G[Карточка созданной игры]
    H --> B[Все игры]
    B --> G
    G --> J[Вступить / выйти / управлять]
    LD --> Q[Предложить исправление или жалобу]
    Q --> M[Статус обращения / модерация]
```

Фактические ограничения сценариев и ещё не реализованные истории приведены в [матрице BA](ba-traceability.md). Автоматические e2e-тесты не считаются тестированием с людьми и не подтверждают BA KPI/NFR.

## Формы, загрузка и ошибки

- HTML constraints и клиентские проверки сохраняют ввод и показывают `aria-invalid`, `aria-describedby`, `role=alert`.
- Все длительные операции имеют loading/busy-состояния; submit блокируется на время команды.
- API-сервисы нормализуют сетевые ошибки и серверные Problem Details; страницы дают повтор загрузки или безопасный повтор команды.
- `GlobalErrorBoundary` перехватывает необработанную ошибку React-дерева и показывает единый экран восстановления. Это последний рубеж, а ожидаемые ошибки остаются локальными и предметными.

## Автоматическая проверка

```powershell
Set-Location src/SteamIRL.Web
npm ci
npm test
npm run build
```

На 24 ноября локально прошли **5 test files / 6 component tests**. Они покрывают пять ключевых компонентов: `App`, `AccountPage`, `SessionCard`, `GlobalErrorBoundary`, `LibraryHome`. Тест библиотеки дополнительно проверяет переключение Basketball/Volleyball без ухода со SPA-страницы. Минимум трёх компонентов выполнен.

Два e2e-сценария находятся в `e2e/core-flows.spec.ts`:

1. каталог активности → реальные начальные площадки;
2. регистрация явно синтетического пользователя → приватный профиль.

Они запускаются после `docker compose up --build --wait`:

```powershell
Set-Location src/SteamIRL.Web
npx playwright install chromium
npm run test:e2e
```

Локальный прогон полного Compose-стенда 24 ноября завершился результатом **2/2 passed**. CI запускает component tests отдельно, затем оба e2e поверх контейнерного стенда и сохраняет Playwright report при любом результате.

## Статус критерия

SPA, bundler, схема архитектуры, user flows, обоснование стека, component/page/service structure, validation, loading states, global error handling, тесты минимум трёх компонентов и два e2e реализованы. Публичное приложение доступно на [Railway](https://web-production-2b534bee.up.railway.app); 25 ноября оба e2e повторно прошли против внешнего URL. Подробности — в [отчёте production deployment](production-deployment-verification-2026-11-25.md).
