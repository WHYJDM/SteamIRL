# CI/CD

Источник: [Diploma Project Knowledge Base — CI/CD](https://fictional-parakeet-5v5zgoe.pages.github.io/04-technical-requirements/04e-infrastructure/cicd/)

Дата сверки: 2 декабря 2026 года. Это рабочий конспект, а не копия закрытой страницы.

CI/CD должен демонстрировать реальную автоматизацию сборки, проверки и доставки. Сложная Kubernetes-инфраструктура не обязательна, но pipeline не должен сводиться к одной команде или полностью ручному процессу.

## Минимальные требования для проходной оценки

### Документация

- Диаграмма `build → tests → artifact → deploy`.
- Описание используемой системы: GitHub Actions, GitLab CI, Azure DevOps, Jenkins или аналог.
- Объяснение каждого автоматизированного этапа и его назначения.
- Список создаваемых artifacts: images, frontend dist, archives, reports и т. п.
- Описание Dev/Test/Production либо эквивалентных, в том числе симулированных, environments.

### Архитектура pipeline

CI содержит как минимум три смысловых этапа:

1. Code checks: lint и/или format check.
2. Build.
3. Unit tests; integration/e2e добавляются при наличии.

CD содержит минимум один вариант доставки:

- deployment на сервер;
- сборка и запуск Docker;
- deployment в Vercel, Netlify, Render, Fly.io, Azure, AWS, GCP или аналог;
- автоматическое обновление artifacts локального сервера.

Рубрика допускает manual trigger CD, если сам процесс после запуска автоматизирован.

### Реализация

- Pipeline автоматически стартует на push и pull request; ручной запуск можно добавить отдельно.
- Используется dependency cache для NuGet, npm, Gradle и т. п.
- Pipeline производит проверяемые artifacts.
- Есть фактическая форма deployment, а не только сборка.

### Качество и ошибки

- Build или test failure останавливает pipeline.
- Логи этапов читаемы.
- В CI видны количество тестов и результаты lint/checks.
- Неуспешная сборка отменяет deployment.
- После deployment проверяется запуск container/server, например healthcheck или smoke test.

### Безопасность

- Секреты находятся в GitHub Secrets, GitLab Variables, Jenkins Credentials или аналогичном защищённом хранилище.
- В коде и YAML нет настоящих секретов.
- Выполняется хотя бы один dependency/security audit: `npm audit`, `dotnet list package --vulnerable`, `pip-audit` или эквивалент.

### Ограничения

- Не загружать artifacts вручную как основной процесс.
- Не хранить секреты в репозитории.
- Не оформлять весь CI/CD одной командой в одном job без этапов и доказательств.
- Не исключать тесты.
- Не оставлять pipeline без документации.
- Не использовать полностью ручной deployment без автоматизированного сценария.

## Требования для максимальной оценки

Нужно выполнить минимум и как минимум два дополнительных направления.

### Advanced CD

- Blue/Green или Canary deployment.
- Zero-downtime release.
- Rollback mechanism.
- Автоматические database migrations в контролируемой deployment-стадии.

### Контейнеризация и orchestration

- Multi-stage Docker builds.
- Compose с несколькими сервисами.
- Kubernetes Deployments, Services и Ingress.
- Автоматический Kubernetes deployment через CI.

### Observability

- Prometheus, Grafana или Elastic Stack.
- Отдельное хранение CI/CD logs.
- Автоматические version tags для images.
- Уведомления о pipeline status в Slack, Teams, Discord или аналог.

### Quality gates

- SonarQube/SonarCloud либо сопоставимый анализ.
- Coverage выше 70%.
- Проверка bugs, vulnerabilities и code smells.
- PR rules: успешный pipeline и обязательный review.

### Infrastructure as Code

- Terraform, Pulumi или Ansible.
- Автоматическое и воспроизводимое создание environments.
- Версионирование инфраструктуры.

## Применение в SteamIRL

Основной workflow находится в `.github/workflows/ci.yml`. Наличие CI, Docker build и ручного Railway deployment нельзя автоматически называть полным CI/CD: нужно отдельно доказать предусмотренную рубрикой стадию доставки. До такой проверки документация должна честно различать CI и CD.
