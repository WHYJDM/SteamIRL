# Containerization

Источник: [Diploma Project Knowledge Base — Containerization](https://fictional-parakeet-5v5zgoe.pages.github.io/04-technical-requirements/04e-infrastructure/containerization/)

Дата сверки: 2 декабря 2026 года. Это рабочий конспект, а не копия закрытой страницы.

Контейнеризация должна обеспечивать воспроизводимый запуск приложения на машине с Docker. Собственные компоненты проекта упаковываются в контейнеры; для PostgreSQL, Redis и других сторонних систем допустимы официальные образы.

## Минимальные требования для проходной оценки

### Docker images

- Отдельный Dockerfile для каждого собственного сервиса.
- Стабильные слои располагаются раньше часто меняющихся.
- `.dockerignore` исключает исходный мусор и локальные артефакты.
- Настройки передаются через environment variables, а не hardcode.
- Persistent data размещаются в volumes.
- Порты настроены корректно, включая `EXPOSE` там, где он нужен.
- Размер образов остаётся разумным: ориентир рубрики — backend меньше 1 GB, frontend меньше 500 MB.
- Временные файлы и package-manager cache удаляются после сборки.
- В runtime image не входят компиляторы, IDE, debug tools и другие ненужные средства.
- Используется multi-stage build, если он применим.
- В image нельзя хранить пароли, токены и ключи.
- Процесс запускается от non-root user.
- Production images имеют версию и не полагаются на плавающий `latest`.

### Docker Compose

- Есть Compose-файл для локального развёртывания.
- Все необходимые сервисы запускаются одной командой Compose.
- Зависимости сервисов определены через `depends_on` и, где нужно, health conditions.
- Компоненты используют изолированные networks.
- База и загружаемые файлы имеют volumes.
- Значения окружения поступают из `.env` или другого неотслеживаемого источника.
- В репозитории есть безопасный `.env.example` без настоящих секретов.

### Документация

- README с командами запуска.
- Назначение каждого image.
- Список environment variables и их смысл.
- Диаграмма контейнерной архитектуры.
- Минимальные требования по RAM и CPU.

## Требования для максимальной оценки

### Оптимизация

- Обоснованный custom base image, если он действительно нужен.
- Эффективное layer caching без ненужной пересборки.
- Очистка старых images в build pipeline.
- Distroless или Alpine base images там, где это безопасно и совместимо.
- Документированная стратегия кэширования слоёв.

### Production readiness

- Healthcheck для каждого контейнера.
- Ограничения CPU и памяти.
- Graceful shutdown и корректная обработка сигналов.
- Restart policies.
- Структурированное JSON-логирование в stdout/stderr.

### Расширенная конфигурация

- Раздельные Compose-конфигурации или overrides для dev/test/prod.
- Secrets management через Docker secrets или внешний vault.
- Дополнительные network policies.

### Наблюдаемость

- Метрики Prometheus или аналогичная интеграция.
- Централизованное логирование.
- Документированный debug mode с подключением debugger при необходимости.
- Метрики использования ресурсов и производительности контейнеров.

## Запрещённые ошибки

### Безопасность

- Секреты в Dockerfile, image или Git.
- `--privileged` без сильного обоснования.
- Пароли по умолчанию.
- Публикация приватных images в публичный registry.

### Архитектура

- Root-процесс без обоснования.
- `latest` в production.
- Hardcoded paths, URLs и configuration.
- Stateful containers без volumes.
- Один fat container для всех компонентов.

### Оптимизация и реализация

- Копирование `node_modules`, virtual environments или `.git` в image.
- Неправильный порядок слоёв.
- Установка пакетов во время запуска вместо build stage.
- Неочищенный package cache.
- Images с известными критическими CVE.
- Отсутствующий `.dockerignore`.
- Игнорирование exit codes и OS signals.
- Логи только в файлы вместо stdout/stderr.
- Неограниченный `COPY . .` без корректной фильтрации.
- Несколько процессов в одном контейнере без supervisor и обоснования.

## Материалы для представления

- Полный Compose-файл и диаграмма build/deployment/service interactions.
- Для каждого image: назначение, base image и причина выбора, итоговый размер и оптимизации.
- Для каждого container: роль, внешние/внутренние порты, volumes, environment variables, healthcheck и resource limits.
- Желательные измерения: build time, размеры до/после оптимизации, cold start всей системы и runtime resource usage.

## Применение в SteamIRL

Проверять `src/SteamIRL.Api/Dockerfile`, `src/SteamIRL.Web/Dockerfile`, `.dockerignore`, `compose.yaml`, `compose.production.yaml` и [deployment.md](../deployment.md) как единый комплект. Секреты, Data Protection keys, `pgdata`, `.env` и `.local` нельзя коммитить.
