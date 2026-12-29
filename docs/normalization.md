# Normalisation and integrity in SteamIRL

The logical model for accounts, public profiles, activities, venues, games and moderation uses third normal form (3NF). This analysis follows the business rules in sections 2.5–2.8 and Appendix A of the BA. The [data dictionary](data-dictionary.md) describes the physical PostgreSQL columns and the [ER diagram](logical-schema.md) shows their relationships.

## From a game listing to 3NF

Consider a listing with one row per player and game. If it held the venue name, activity name, capacity, player display name and join time, a single profile edit could require changes to many rows.

1. **First normal form (1NF).** Each row identifies one response by one player. The model stores supported activities in `location_activities`, proposed activities in `submission_activities` and saved activities in `user_library_activities`. Each link represents one pair.
2. **Second normal form (2NF).** In a listing keyed by `(SessionId, UserId)`, capacity depends on `SessionId` alone and the display name depends on `UserId` alone. These facts belong in `sessions` and `public_profiles`. The time of the latest join and the withdrawal time depend on the complete pair in `participations`.
3. **Third normal form (3NF).** A game identifies its venue and activity. Storing their names in `sessions` would introduce dependencies such as `Id → LocationId → venue name`. The name belongs in `locations`. The API joins the tables by key, so a venue rename appears in the next listing without updating any game.

For every non-trivial dependency `X → A`, 3NF requires that `X` identify the row uniquely or that `A` belong to a candidate key. The dependencies below follow from the business rules and key constraints. A sample of rows alone cannot establish them. See [Rensselaer Polytechnic Institute, Normalization](https://www.cs.rpi.edu/academics/courses/fall24/csci4380/fall2024/course_notes/normalization.html).

## Accounts and Identity

The account relation has a primary key `AspNetUsers.Id`. The registration endpoint validates the email, assigns an internal login name from the new UUID and asks ASP.NET Core Identity to create the account. Identity maintains the two lookup values. The demo seeder uses the synthetic email as the internal login name. Both paths supply a login and an email.

| Dependency | Basis |
| --- | --- |
| `Id → Email, UserName, CreatedAt, PasswordHash, …` | One account owns its authentication state, lockout counters and security markers. |
| `NormalizedEmail → Id` | The unique `EmailIndex` identifies one account for each supplied lookup value. |
| `NormalizedUserName → Id` | The unique `UserNameIndex` identifies one account for each supplied login lookup value. |
| `Email → NormalizedEmail` and `UserName → NormalizedUserName` | Identity applies a deterministic normaliser. The resulting values are alternate keys for registered accounts. |
| `public_profiles.UserId → DisplayName, AvatarUrl, BackgroundUrl, ThemeColor` | The profile key is also a foreign key to the account. A display name can be shared by different users. |

For a registered account, `Email → NormalizedEmail → Id` means that the supplied email itself identifies the account. The same reasoning applies to `UserName`. Each determinant is therefore a superkey in the registered-account model. The lookup columns do not introduce a dependency between two non-key facts. The account and profile relations satisfy 3NF under these rules.

The physical Identity columns allow NULL. PostgreSQL permits multiple NULLs in these unique indexes. Only `Id` is an unconditional key of the whole table. The alternate-key argument applies to accounts with populated lookup values. Registration requires a valid email, and the application sets `RequireUniqueEmail` to true. The same distinction applies to the supplied role name and `NormalizedName` in `AspNetRoles`.

A profile edit changes one row in `public_profiles`. Game listings and comments retrieve the current display name through the account relationship. The profile contains no credentials. Joining it to the account on the shared key produces at most one matching profile.

Sources include the [registration endpoint](../src/SteamIRL.Api/Features/Accounts/AccountEndpoints.cs), [Identity configuration](../src/SteamIRL.Api/Program.cs), [EF model](../src/SteamIRL.Api/Data/AppDbContext.cs), [Identity model documentation](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/customize-identity-model?view=aspnetcore-10.0) and [PostgreSQL unique indexes](https://www.postgresql.org/docs/17/indexes-unique.html).

## Functional dependencies by relation

Each row lists the key and the facts that depend on it. The [dictionary](data-dictionary.md) gives the full attribute lists. Partial unique indexes apply only to rows satisfying their predicates.

| Relation | Key and dependent facts | Reason for the separation |
| --- | --- | --- |
| `AspNetRoles` | `Id → Name, NormalizedName, ConcurrencyStamp` | A supplied normalised name uniquely identifies the role. Membership lives in a separate relation. |
| `AspNetUserRoles` | `(UserId, RoleId)` | The pair records membership. There are no additional attributes. |
| `AspNetUserClaims` | `Id → UserId, ClaimType, ClaimValue` | One account may have several claims. |
| `AspNetRoleClaims` | `Id → RoleId, ClaimType, ClaimValue` | Each claim belongs to one role. |
| `AspNetUserLogins` | `(LoginProvider, ProviderKey) → UserId, ProviderDisplayName` | Identity stores the display label with each external login. SteamIRL currently uses local login. |
| `AspNetUserTokens` | `(UserId, LoginProvider, Name) → Value` | The value belongs to one named token for one account and provider. |
| `profile_comments` | `id → profile_user_id, author_id, body, created_at` | A given author can write multiple comments on one profile. The API reads author details from the profile. |
| `user_library_activities` | `(user_id, activity_id) → added_at` | The time belongs to this user’s selection. Activity details remain in the catalogue. |
| `activities` | `id → slug, name, description, category, media, creator and removal details` | The unique, required `slug` also identifies the activity. Category is a text label with no separate category attributes. |
| `activity_submissions` | `Id → AuthorId, proposed content, State, SubmittedAt` | Proposals retain the content submitted for review. The same slug can appear in different proposals. |
| `activity_submission_decisions` | `Id → SubmissionId, ModeratorId, Action, Reason, DecidedAt` | The unique, required `SubmissionId` is also a key. Each submission can have one final decision. |
| `locations` | `Id → name, description, address, coordinates, source, access details, status and revision` | Each venue has one current record. Its supported sports live in a link table. |
| `location_activities` | `(LocationId, ActivityId) → IsEnabled` | One sport can be enabled at one venue and disabled at another. |
| `sessions` | `Id → LocationId, ActivityId, OrganiserId, schedule, capacity, skill, equipment, cancellation and timestamps` | The same venue and sport can host many games. The compound foreign key checks the pair. |
| `participations` | `(SessionId, UserId) → JoinedAt, LeftAt` | The pair identifies one response. Rejoining updates that row. |
| `location_submissions` | `Id → AuthorId, LocationId, BaseRevision, proposed details, evidence, state and submission time` | Several authors can propose different changes to the same venue revision. |
| `submission_activities` | `(SubmissionId, ActivityId)` | The pair identifies one proposed sport. The link carries no extra attributes. |
| `content_reports` | `Id → AuthorId, target, Reason, Details, State, SubmittedAt` | The report has one target. Its author and target can recur in other reports. |
| `moderation_decisions` | `Id → target, ModeratorId, Action, Reason, DecidedAt, AffectedSessions and snapshots` | Each populated target reference is unique within its type. A report or submission can receive one final decision. |
| `store_events` | `id → kicker, title, description, image_url, updated_at, updated_by_id` | The announcement stores the editor’s identifier. The API uses the seeded row with ID 1. |
| `idempotency_requests` | `Id` and `(UserId, Key)` each identify the command, request digest, stored outcome and timestamps. | The retry key belongs to one account. The cache has a derived expiry described below. |
| `__EFMigrationsHistory` | `MigrationId → ProductVersion` | EF Core records the version used for each applied migration. |

## Physical storage decisions

The 3NF analysis covers relational business facts. The physical schema also stores structured values and derived data for specific operations.

- **Activity media.** `activities.photo_urls_json` and `activity_submissions.PhotoUrlsJson` hold an ordered JSON array of up to four distinct HTTPS URLs. The submission endpoint validates the array and the API reads it as a unit. At the individual URL level the logical relations are `ActivityPhoto(activity_id, position, url)` and `SubmissionPhoto(submission_id, position, url)`, each keyed by its owner and position. The physical schema stores these lists inline.
- **Activity removal.** The API sets `is_removed` and `removed_at` together and clears both on restoration. The flag is a stored copy of the removal state used in catalogue filters. A logical model can derive it from the presence of a removal timestamp.
- **Duplicate detection.** `location_submissions.Fingerprint` is a digest of the submission kind, requested target, requested base revision, normalised name, rounded coordinates and sorted activity IDs. For a new venue the request has no target or base revision. The digest supports concurrent duplicate checks across the proposal and its activity links. The original fields and links remain authoritative.
- **Historical snapshots.** `OriginalDataJson` is JSON null for a new venue or a snapshot of the previous revision for a correction. `BeforeJson` and `AfterJson` capture venue details and enabled activity IDs, a game’s cancellation fields, or a venue and its affected games. They preserve the evidence reviewed at decision time even when the current record changes.
- **Command replay.** `ResponseJson` stores the original API result or problem details for a retry. The client can retrieve the current state separately. The application sets `ExpiresAt = CreatedAt + 24 hours` on each write. This yields a non-key dependency `CreatedAt → ExpiresAt` under the current policy. The cache stores the deadline to support indexed expiry checks. A strictly normalised cache would compute the deadline from the completion time.
- **Read models.** The API and reporting views compute active response counts, remaining places and game status. These values can change with a withdrawal or the passage of time. The order of precedence is Cancelled, Expired, Full, Open.

Implementation evidence includes [activity validation](../src/SteamIRL.Api/Features/ActivitySubmissions/ActivitySubmissionEndpoints.cs), [venue proposals](../src/SteamIRL.Api/Features/Moderation/SubmissionCommands.cs), [audit snapshots](../src/SteamIRL.Api/Features/Moderation/ModerationCommands.cs), [command replay](../src/SteamIRL.Api/Features/Sessions/IdempotentCommands.cs) and [game queries](../src/SteamIRL.Api/Features/Sessions/SessionQueries.cs).

## Integrity and transactions

PostgreSQL enforces primary and foreign keys, required fields and unique indexes. Foreign keys use restrictions for historical game and moderation references and cascading deletes for account-owned Identity records. The composite foreign key in `sessions` requires an existing venue and activity pair. The API also checks publication status and whether the link is enabled.

The CHECK constraints cover coordinate ranges, venue revisions, allowed states, capacity from 1 to 30 additional players, end time after start time and withdrawal at or after joining. A report references exactly one venue or game. A moderation decision references exactly one submission or report and has an action valid for that target.

- **Joining a game.** The command starts a transaction, locks the acting account and checks the retry key. It takes a shared lock on the venue and locks the game row using `FOR UPDATE`. After the wait it reads the database clock and counts active responses. Competing players see the committed result before checking the last place. The response and participation change commit together.
- **Reviewing a proposal.** Venue moderation locks the venue and submission, checks the base revision, applies the change and records the decision and snapshots within the command transaction. Activity approval locks the proposal and commits the catalogue entry, review state and decision together. A failed transaction rolls back its writes.
- **Preventing duplicates.** Partial unique indexes constrain open reports by author, target and reason, pending venue proposals by author and fingerprint, and pending activity proposals by author and slug. A separate index prevents two approved new venues with the same fingerprint.

## Index choices

| Index columns | Query supported |
| --- | --- |
| `sessions(ActivityId, EndsAt)` and `sessions(LocationId, EndsAt)` | Find games by sport or venue and end time. |
| `sessions(OrganiserId, CreatedAt)` | Count recent invitations for the immediate-game limit. |
| `participations(UserId, LeftAt)` | Find a user’s active and past responses. |
| `(State, SubmittedAt)` and `(AuthorId, SubmittedAt)` on proposals and reports | Read review queues and an author’s own submissions. |
| `profile_comments(profile_user_id, created_at, id)` | Load recent comments for one profile with a deterministic order. |
| `idempotency_requests(UserId, Key)` and `idempotency_requests(ExpiresAt)` | Find a stored response and locate expired keys. |

The [dictionary](data-dictionary.md) lists every index, including primary key and foreign key indexes. PostgreSQL may choose a sequential scan for a small demo dataset. The index definitions establish the intended access paths. NFR01 requires a separate load measurement.
