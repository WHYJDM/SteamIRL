# Database verification

## Local run on 29 December 2026

The verification used PostgreSQL 17.5, .NET 10 and EF Core 10.0.16 in an isolated local cluster. The working tree includes 13 migrations through `20261126130034_EditableStoreEvent`. The two databases were `steamirl_3nf_demo` for EF Core and `steamirl_3nf_ddl` for the SQL script. All test accounts were synthetic.

| Check | Observed result |
| --- | --- |
| Schema creation | EF Core applied all 13 migrations. The model check found no pending changes. Applying [schema.sql](../database/schema.sql) twice to the second database completed successfully. |
| Metadata comparison | [describe.sql](../database/describe.sql) returned identical table, view, column, constraint and index metadata from both databases. |
| Tables and constraints | 23 application and Identity tables plus `__EFMigrationsHistory`, 24 primary keys, 34 foreign keys, 25 CHECK constraints and three reporting views. |
| Indexes | 67 indexes, including 37 unique indexes. The unique count includes 24 primary key indexes and seven partial unique indexes. |
| Reference seed | Applying [seed-reference.sql](../database/seed-reference.sql) twice after the DDL left four catalogue activities. |
| Demo seed | Two executions produced two demo accounts, one planned game and one participation before browser checks. The reporting view showed two additional places, one active response and one remaining place. |
| Application login | `si_3nf_app` had false values for `rolsuper`, `rolcreatedb`, `rolcreaterole` and `rolbypassrls`. Creating objects, assigning roles and changing or deleting decisions were denied. Inserting a game was allowed. |
| Reader | `si_3nf_reader` queried all three views. Both demo addresses appeared as `***@***`. A direct count on `public."AspNetUsers"` failed with permission denied. |
| Audit triggers | As the schema owner, attempted UPDATE, DELETE and TRUNCATE on each decision table in a transaction containing synthetic decisions. All six attempts returned SQLSTATE `55000`. The transaction rolled back. |
| Automated tests | `dotnet test SteamIRL.sln --no-build` passed 102 domain tests and 120 integration tests. The two Node test suites passed seven tests. |
| Browser | Automated Edge checks covered registration, profile editing, guest access without email, logout, sign-in with upper-case email, game creation, taking the last place, withdrawal and cancellation. The ER diagram rendered with Mermaid 11.17.2. |
| Repository | [Check-Repository.ps1](../scripts/Check-Repository.ps1) scanned 268 tracked files and found no prohibited paths or supported credential signatures. The check covers a defined set of patterns. |

The teacher's review reported 20 tables and 22 CHECK constraints. The later schema includes four additional tables for activity proposals, their decisions, profile comments and storefront announcements. The activity submission migration adds three CHECK constraints. The current counts include the EF migration journal.

## Reproduce the checks

Use a dedicated local database. Follow the [access setup](database-security.md) and [assessment checklist](expert-checklist.md). For an independent SQL installation, apply the DDL to a second empty database with its own owner. The following commands assume the standard PostgreSQL environment variables identify that database and its schema owner.

```sh
psql -X -v ON_ERROR_STOP=1 -f database/schema.sql
psql -X -v ON_ERROR_STOP=1 -f database/schema.sql
psql -X -v ON_ERROR_STOP=1 -f database/seed-reference.sql
psql -X -v ON_ERROR_STOP=1 -f database/seed-reference.sql
psql -X -v ON_ERROR_STOP=1 -At -f database/describe.sql
```

Compare the metadata with the same query on the EF database. The test of permissions uses the application and reader logins separately. The [integration suite](../tests/SteamIRL.Api.IntegrationTests/DatabaseAccessTests.cs) provisions disposable databases for its permission and audit checks.

### Schema and account checks

Run the following queries as the migrator on the isolated demo database. The output shows counts and index definitions without exposing user values.

```sql
SELECT c.relkind, count(*)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname IN ('public', 'reporting') AND c.relkind IN ('r', 'v')
GROUP BY c.relkind;

SELECT con.contype, count(*)
FROM pg_constraint con JOIN pg_namespace n ON n.oid = con.connamespace
WHERE n.nspname = 'public' AND con.contype IN ('p', 'f', 'c')
GROUP BY con.contype;

SELECT count(*) AS applied_migrations FROM public."__EFMigrationsHistory";

SELECT count(*) AS audit_triggers
FROM pg_trigger
WHERE NOT tgisinternal AND tgrelid IN (
    'public.moderation_decisions'::regclass,
    'public.activity_submission_decisions'::regclass
);

SELECT count(*) AS accounts,
       count("NormalizedEmail") AS email_keys,
       count("NormalizedUserName") AS login_keys
FROM public."AspNetUsers";

SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'AspNetUsers'
  AND indexname IN ('EmailIndex', 'UserNameIndex');
```

The expected counts are 24 ordinary tables (`r`), three views (`v`), 24 primary keys (`p`), 34 foreign keys (`f`), 25 checks (`c`), 13 migrations and four audit triggers. The account counts depend on the dataset. At the time of this check, all five synthetic accounts had both lookup values. The unique indexes enforce uniqueness for populated values. See the [account dependency analysis](normalization.md#accounts-and-identity).

## Earlier verification record

The original local run on 11 November 2026 covered six migrations, 19 tables including the EF journal and three views. It passed 111 Release integration tests, seven frontend tests and the React/TypeScript production build. EF reported no pending model changes. The test suite included 13 additional checks for database roles, masking, audit protection, ownership transfer and repeatable seeding.

The earlier local web process used `steamirl_app` with the startup guard enabled. Automated Edge scenarios covered account registration, login and profiles, planned and immediate games, participation, withdrawal, capacity and cancellation, venue proposals, corrections, reports and moderation. The completed scenarios had no unhandled JavaScript errors or unexpected API 5xx responses.

The November run also verified an empty installation through both migrations and DDL, repeatable grants, transfer of an existing table and its Identity sequence, and restricted access to an unlisted table. The owner received SQLSTATE `55000` for attempts to change or truncate audit records. The demo seeder used a dedicated `steamirl_demo` database, `[ДЕМО]` display names and `example.invalid` addresses.

The original Git environment used the local review bundle and fallback metadata because the root `.git` was read-only. The public repository became the primary source on 12 November. At that time the remote workflow on `2fa8e17` had failed due to a test database migration race and skipped the container job. The local fix and subsequent results were recorded separately. The November Docker configuration check passed, while the unavailable Docker Engine prevented the full nginx run. The later deployment has its own [verification report](production-deployment-verification-2026-11-25.md).

## Scope

These results describe local runs. The browser checks were automated. Game responses represent intent to attend, and the capacity counts additional players. The assessment does not establish human usability outcomes, production load, backup recovery, seven-day availability or completion of all BA stories. See the [BA traceability matrix](ba-traceability.md) for the remaining work, including US07, US12 and US19.
