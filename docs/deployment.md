# Production deployment

25 ноября 2026 года Railway deployment опубликован и проверен по адресу [https://web-production-2b534bee.up.railway.app](https://web-production-2b534bee.up.railway.app). Фактические статусы, внешние проверки и ограничения зафиксированы в [отчёте](production-deployment-verification-2026-11-25.md). Ниже также сохранён альтернативный порядок самостоятельного развёртывания на VPS.

## Текущий Railway deployment

В Railway project `SteamIRL` работают отдельные `web`, `api` и PostgreSQL services. Публичный домен назначен только web-сервису; API и БД доступны через приватную сеть. API запускает `deploy/railway-predeploy.sh`, который последовательно выполняет bootstrap ролей, migrations и grants, после чего обычный runtime использует только ограниченный `steamirl_app`. Пароли передаются через sealed environment variables и не хранятся в Git.

Web nginx использует динамический Railway DNS для приватного API и сохраняет внешний HTTPS scheme в forwarded headers. Health checks: `/` для web и `/health/ready` для API. Текущий опубликованный deployment первоначально выполнен Railway CLI из локального каталога. GitHub Actions публикует API/web images в GHCR с immutable SHA tags. Для завершения автоматического production deployment владелец должен один раз выдать Railway GitHub App доступ к `WHYJDM/SteamIRL`; после этого API и web подключаются к `main` с ожиданием успешных GitHub checks. До такой настройки и первого успешного run новая цепочка не считается внешне подтверждённой; детали приведены в [отчёте от 5 декабря](backend-improvements-verification-2026-12-05.md).

На trial/free плане постоянный volume занят PostgreSQL. Data Protection keys API не имеют отдельного постоянного volume, поэтому после redeploy API ранее выданные cookies могут стать недействительными. Это ограничение не скрывается и должно быть устранено отдельным постоянным хранилищем ключей, если потребуется сохранение сессий между redeploy.

## Требования к серверу

- Linux VPS с Docker Engine и Docker Compose plugin;
- публичные TCP 80/443 и UDP 443, закрытый PostgreSQL;
- DNS A/AAAA для выбранного домена на адрес VPS;
- каталог проекта из обычного Git clone;
- отдельное внешнее хранилище для зашифрованных backup.

`compose.production.yaml` не публикует PostgreSQL или API на host. Единственная внешняя точка — Caddy на 80/443. Caddy автоматически получает и обновляет TLS-сертификат. API использует `${DATABASE_ROLE_PREFIX}_app`, тогда как bootstrap и migrations выполняются одноразовыми сервисами с отдельными полномочиями.

## Первый запуск

```bash
git clone https://github.com/WHYJDM/SteamIRL.git
cd SteamIRL
cp deploy/production.env.example .env.production
chmod 600 .env.production
# Заполнить домен и четыре разные случайные пароля.
docker compose --env-file .env.production -f compose.production.yaml config --quiet
docker compose --env-file .env.production -f compose.production.yaml up --build --wait --wait-timeout 300
```

Проверка после запуска:

```bash
curl --fail https://YOUR_DOMAIN/health/ready
curl --fail https://YOUR_DOMAIN/openapi/v1.json
curl --fail https://YOUR_DOMAIN/api/activities
```

Затем вручную проверить регистрацию, вход, создание Planned/Immediate игры, вступление вторым синтетическим аккаунтом, выход и повторный вход. Использовать только явно помеченные синтетические данные и `example.invalid`/`example.test` адреса.

## Обновление

Перед обновлением создать backup и проверить, что он читается. Затем:

```bash
git fetch --ff-only
git pull --ff-only
docker compose --env-file .env.production -f compose.production.yaml up --build --wait --wait-timeout 300
```

Не запускать обычный API с administrator или migration owner. Не хранить `.env.production`, PostgreSQL data, Data Protection keys, backup или TLS state в Git.

## Что ещё обязательно проверить

- DNS и TLS с внешней сети, а не только с VPS;
- secure cookie и повторный вход после перезапуска API (проверка постоянных Data Protection keys);
- ограниченные права `${DATABASE_ROLE_PREFIX}_app`;
- восстановление backup на отдельной тестовой БД;
- журналы Caddy/API без паролей, cookie, CSRF token и персональных данных;
- firewall: наружу доступны только 22 (если нужен SSH), 80 и 443;
- политика обновлений образов и мониторинг `/health/ready`.

Наличие этого файла не подтверждает BA NFR05/NFR06: для них нужны соответственно длительное наблюдение доступности и зафиксированная проверка восстановления backup.
