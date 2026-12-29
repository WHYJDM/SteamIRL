# PostgreSQL access and secrets

SteamIRL uses separate PostgreSQL logins for schema changes, HTTP requests and reporting. The installer uses an administrative connection for the initial bootstrap of a dedicated database. The API connects with the restricted application login.

## Access matrix

The default role prefix is `steamirl`. Set `DatabaseRoles__Prefix` or `DATABASE_ROLE_PREFIX` to a distinct value for each database in the same cluster. PostgreSQL roles are shared across a cluster, so reusing a prefix can change another database's login passwords.

| Login | Purpose | Allowed operations | Limits |
| --- | --- | --- | --- |
| Installation administrator | Bootstrap the dedicated database | Create roles, transfer ownership and set initial permissions | The HTTP service receives only the application credentials. |
| `steamirl_migrator` | Own the database and schema | Apply migrations, seed data, grant permissions and run the CLI for moderator assignments | No superuser, database creation, role creation, replication, bypass of row security or inherited memberships. |
| `steamirl_app` | Handle HTTP requests | Read the listed application tables, write operational data and insert moderation decisions | No DDL, role assignment, audit edits, reporting access or migration history access. |
| `steamirl_reader` | Read reports for assessment | Use the `reporting` schema and select from three views | No base table access, credentials, private reports, audit snapshots or writes. |

The three project roles use `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOREPLICATION`, `NOBYPASSRLS` and `NOINHERIT`. The [grant implementation](../src/SteamIRL.Api/Data/DatabaseAccess.cs) lists each table explicitly. The application receives `UPDATE` on operational tables where it uses row locks such as `SELECT … FOR UPDATE`.

The application login can delete profile comments, library entries and expired retry records. It can also delete activities, dependent links, games and participations during the moderator-only activity purge. Foreign keys constrain this operation. Both decision tables grant the application only `SELECT` and `INSERT`. Identity role membership is read-only for the application.

PostgreSQL grants apply to the shared application login. The API checks the authenticated account, resource ownership and moderator status for individual requests. The application uses API authorisation for these checks. The `Moderator` role is an ASP.NET Core Identity role assigned by a separate CLI command.

## Setup and verification

1. Run `--bootstrap-database` as the installation administrator on the dedicated database. The command creates the three roles, sets passwords from the environment, revokes public access and transfers ownership to the migrator. Identity sequences follow their tables. Bootstrap rejects unexpected elevated privileges and memberships.
2. Run `--migrate` as the migrator, then `--grant-database-access` with the same login. Review the allowlist and reapply grants after every schema change. New tables require explicit grants.
3. Start the API with the application login. [Compose](../compose.yaml) runs the one-off services in the order `bootstrap → migrate → grant-access` before the API. The [local setup script](../scripts/Initialize-LocalDatabase.ps1) uses the same sequence.
4. Run [verify-access.sql](../database/verify-access.sql) as the application login. Check the actual `current_user`, role flags and permissions. The expected result is false for elevated capabilities and true for inserting games.
5. Run [expert-queries.sql](../database/expert-queries.sql) as the reader. Confirm that email is masked and the three reports load. A separate attempt to select from `public."AspNetUsers"` should fail with insufficient privilege.

Keep the original `POSTGRES_USER` when reusing an existing Docker volume. Changing the environment file alone leaves the original login in place. The bootstrap command sets the project passwords again on each run. Keep the existing secrets file unless intentionally rotating credentials. For an existing local database the initialisation script accepts a separate `STEAMIRL_ADMIN_CONNECTION`.

At startup `DatabaseAccess.VerifyApplication` checks the connected user for privileged attributes, database or object ownership, permission to create objects in `public` and membership in other roles. It rejects a connection that fails these checks. Disposable integration fixtures can set `Testing:SkipDatabaseRoleCheck` for their setup. The normal local launch script clears this flag. The [access tests](../tests/SteamIRL.Api.IntegrationTests/DatabaseAccessTests.cs) exercise a restricted login and verify rejection of the administrator and owner.

## Reporting and audit

- `reporting.account_directory` exposes the account ID, public display name and `***@***` for a supplied email. A missing email yields NULL. The view omits addresses, password hashes, lookup values, security markers and tokens. The ID and display name remain identifiable, so access is restricted.
- `reporting.location_catalogue` shows approved venues with enabled activity links.
- `reporting.session_overview` shows games at approved venues with enabled links, including additional capacity, active responses, remaining places and calculated status. A response expresses intent to attend.
- Both catalogue and game views check venue approval and link status. Their current SQL has no filter on `activities.is_removed`. The reader is intended for controlled assessment.
- Four triggers call `public.protect_moderation_decision()` on `moderation_decisions` and `activity_submission_decisions`. They reject row updates and deletes and table truncation with SQLSTATE `55000`. This protects the audit from accidental changes even under the owner login. The function uses a fixed search path and runs with invoker privileges. A controlled retention process under US19 would require separate review by the schema owner.

The [reporting migration](../src/SteamIRL.Api/Data/Migrations/20261111183414_DatabaseAssessmentArtifacts.cs) defines the views and trigger function. The [activity decision migration](../src/SteamIRL.Api/Data/Migrations/20261125191805_ProtectActivitySubmissionDecisions.cs) extends protection to activity proposals.

## Secret handling

Registration uses ASP.NET Core Identity to hash passwords and stores the encoded result in `PasswordHash`. The API uses the Identity password verifier. PostgreSQL login passwords are separate from account passwords.

[New-LocalSecrets.ps1](../scripts/New-LocalSecrets.ps1) generates four independent random values, suppresses their output and refuses to overwrite an existing file. The [environment template](../.env.example) contains placeholders. Restrict local access to the actual secrets file. Use protected secret storage and TLS for public hosting.

The [ignore rules](../.gitignore) exclude local secrets, Data Protection keys, PostgreSQL data and test artifacts. CI generates passwords for each run and masks them in logs. The test suite creates account passwords in memory. [Check-Repository.ps1](../scripts/Check-Repository.ps1) checks tracked paths and supported credential patterns without printing matched values. Its scope is limited to the patterns it recognises.

The migrations and [DDL](../database/schema.sql) contain schema definitions and public seed records. The [metadata export](../database/describe.sql) reads PostgreSQL system catalogues only. The assessment uses synthetic accounts and excludes user dumps and cluster passwords.

Further reading includes [PostgreSQL privileges](https://www.postgresql.org/docs/17/ddl-priv.html), [view permissions](https://www.postgresql.org/docs/17/sql-createview.html) and [default privileges](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html).
