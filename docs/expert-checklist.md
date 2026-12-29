# SteamIRL database assessment

SteamIRL uses PostgreSQL 17 with EF Core for transactional operations. A game invitation, a player response and a moderation decision each require consistent writes across related records. PostgreSQL provides the foreign keys, transactional row locks and unique indexes used by these operations.

The [public repository](https://github.com/WHYJDM/SteamIRL) and its [README](../README.md) are the entry points for review. The [course notes](course-criteria/database.md) and [assessment requirements](assessment-requirements.md) retain the original criteria. The [verification report](database-assessment-verification.md) records the local checks and the schema version tested.

## Assessment materials

| Requirement | Evidence |
| --- | --- |
| Repository access and secrets | [README](../README.md), [environment template](../.env.example), [local secret generator](../scripts/New-LocalSecrets.ps1), [ignore rules](../.gitignore) and [repository check](../scripts/Check-Repository.ps1). |
| Data dictionary | [Columns, PostgreSQL types, nullability, defaults, validation, keys and indexes](data-dictionary.md) exported from system catalogues. |
| Logical schema | [ER diagram](logical-schema.md) with the 23 application and Identity tables, cardinalities and composite keys. |
| Schema versioning | [13 EF Core migrations](../src/SteamIRL.Api/Data/Migrations) and the [idempotent SQL script](../database/schema.sql). EF records applied versions in `__EFMigrationsHistory`. |
| Normalisation | [1NF, 2NF and 3NF analysis](normalization.md) including the account keys, an example of decomposition, functional dependencies and physical storage decisions. |
| Integrity | [Constraints and transactions](normalization.md#integrity-and-transactions), [game tests](../tests/SteamIRL.Api.IntegrationTests/SessionTests.cs) and [moderation tests](../tests/SteamIRL.Api.IntegrationTests/ModerationTests.cs). |
| Roles | [Access matrix and bootstrap](database-security.md), [runtime permission query](../database/verify-access.sql) and [integration tests](../tests/SteamIRL.Api.IntegrationTests/DatabaseAccessTests.cs). |
| Reference data | [Activity seed](../database/seed-reference.sql), [venue seed](../src/SteamIRL.Api/Features/Locations/LocationSeed.cs) and [EF model](../src/SteamIRL.Api/Data/AppDbContext.cs). |
| Test data | [Demo seeder](../src/SteamIRL.Api/Data/DemoData.cs) and [PowerShell wrapper](../scripts/Seed-LocalDemo.ps1) for a dedicated local `_demo` database. |
| Indexes | [Query patterns and reasons for each index group](normalization.md#index-choices). |
| Views and masking | [Reader queries](../database/expert-queries.sql) for the account directory, venue catalogue and game overview. The directory masks each supplied email as `***@***`. |
| Triggers | [Reporting and audit migration](../src/SteamIRL.Api/Data/Migrations/20261111183414_DatabaseAssessmentArtifacts.cs) and [activity decision protection](../src/SteamIRL.Api/Data/Migrations/20261125191805_ProtectActivitySubmissionDecisions.cs). |
| Business scope | [BA traceability](ba-traceability.md) covers US01–20 and records remaining work. |

## Demonstration sequence

1. Open the dictionary, diagram and normalisation analysis. Trace a game from its venue and activity pair to the player response. Show how a profile change updates the display name for all listings through a join.
2. On a dedicated local database run the migrations as the migrator or apply the idempotent DDL. Repeat the reference seed and verify that the catalogue still contains the four initial sports. Use the [metadata queries](database-assessment-verification.md#schema-and-account-checks) to inspect keys, constraints and account indexes.
3. Run [verify-access.sql](../database/verify-access.sql) with the application credentials. Check that the login can create a game and lacks elevated privileges. Start the API with the same restricted login.
4. Use synthetic accounts to create a game with one additional place, join it, leave and cancel it. Show the composite participation key and the integration test for simultaneous attempts to take the final place.
5. Connect as the reader and run [expert-queries.sql](../database/expert-queries.sql). Check the email mask, then verify that `SELECT count(*) FROM public."AspNetUsers"` fails.
6. Show a moderator decision and the [audit tests](../tests/SteamIRL.Api.IntegrationTests/DatabaseAccessTests.cs). Use a disposable database for any modification attempts. Both decision tables reject UPDATE, DELETE and TRUNCATE.
7. Explain that responses express intent to attend. The report covers local engineering checks. The BA matrix tracks unfinished stories and the separate measurements needed for KPIs and non-functional requirements.

## Local demo setup

Create an empty local database named `steamirl_demo` with an administrative connection. Use a distinct role prefix and an unused secrets file. The commands below assume the PostgreSQL server listens on port 55432. Supply `-DatabasePort` to the setup and seed scripts for another port.

```powershell
New-Item -ItemType Directory -Path .local -Force
powershell -NoProfile -File scripts/New-LocalSecrets.ps1 -OutputPath .local/demo.env -DatabaseName steamirl_demo -RolePrefix steamirl_demo
powershell -NoProfile -File scripts/Initialize-LocalDatabase.ps1 -SecretsPath .local/demo.env
$demoBytes = New-Object byte[] 24
$demoGenerator = [Security.Cryptography.RandomNumberGenerator]::Create()
$demoGenerator.GetBytes($demoBytes)
$demoGenerator.Dispose()
$env:Demo__Password = 'Aa1' + ([BitConverter]::ToString($demoBytes)).Replace('-', '')
powershell -NoProfile -File scripts/Seed-LocalDemo.ps1 -SecretsPath .local/demo.env
```

The seed wrapper enables Development and `Demo__AllowSeed` for the CLI. Keep the generated password in a local secret store if needed for the demonstration. Clear `Demo__Password` from the process afterwards. The two `[ДЕМО]` accounts use `demo-organiser@example.invalid` and `demo-player@example.invalid`. The seed creates a planned game for the following day with one response and grants no moderator role. Repeating it preserves the original game, even after expiry.

## Maintenance

After a schema change, review grants, regenerate the DDL and refresh the dictionary and diagram from a fully migrated database. Set `ConnectionStrings__Database` for EF Core and `PGHOST`, `PGPORT`, `PGDATABASE` and `PGUSER` for the local schema owner. Supply credentials outside Git. Run the following from the repository root with the EF CLI matching the project version.

```powershell
dotnet ef migrations script --idempotent --project src/SteamIRL.Api --output database/schema.sql
powershell -NoProfile -File scripts/Export-DatabaseDocumentation.ps1 -Psql psql
```

Update functional dependencies and the access matrix when the model changes. Inspect the generated diff and repeat the [verification steps](database-assessment-verification.md).

The original assessment package was prepared on 11 November 2026. A local `SteamIRL-review.bundle` and `.local/review-git` supported the earlier restricted environment. The public Git repository became the primary source on 12 November. The expert schedules the assessment slot. The [UX materials](ux/README.md) cover a separate criterion.
