# SteamIRL data dictionary

The PostgreSQL catalogue contains 24 tables including EF Core migration history and 3 reporting views. The export reads metadata only.

The NOT NULL column records the database constraint. For views it describes the view column metadata. The API applies additional validation, including email checks, URL rules and text lengths. Timestamps with time zone identify instants. The UI displays local time in Europe/Vilnius.

See the [logical schema](logical-schema.md), [normalisation and integrity rules](normalization.md) and [access matrix](database-security.md).

## public.AspNetRoleClaims

Identity claims assigned to a role.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | integer | True | IDENTITY BY DEFAULT | Record identifier |
| RoleId | uuid | True | — | Application role |
| ClaimType | text | False | — | Claim type |
| ClaimValue | text | False | — | Claim value |

**Constraints**

- `FK_AspNetRoleClaims_AspNetRoles_RoleId` — `FOREIGN KEY ("RoleId") REFERENCES "AspNetRoles"("Id") ON DELETE CASCADE`.
- `PK_AspNetRoleClaims` — `PRIMARY KEY ("Id")`.

**Indexes**

- `CREATE INDEX "IX_AspNetRoleClaims_RoleId" ON public."AspNetRoleClaims" USING btree ("RoleId")`.
- `CREATE UNIQUE INDEX "PK_AspNetRoleClaims" ON public."AspNetRoleClaims" USING btree ("Id")`.

## public.AspNetRoles

Application roles such as Moderator. PostgreSQL uses a separate set of roles.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| Name | character varying(256) | False | — | Application role name |
| NormalizedName | character varying(256) | False | — | Unique lookup value for a supplied role name |
| ConcurrencyStamp | text | False | — | Identity optimistic concurrency token |

**Constraints**

- `PK_AspNetRoles` — `PRIMARY KEY ("Id")`.

**Indexes**

- `CREATE UNIQUE INDEX "PK_AspNetRoles" ON public."AspNetRoles" USING btree ("Id")`.
- `CREATE UNIQUE INDEX "RoleNameIndex" ON public."AspNetRoles" USING btree ("NormalizedName")`.

## public.AspNetUserClaims

Identity claims assigned to an account.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | integer | True | IDENTITY BY DEFAULT | Record identifier |
| UserId | uuid | True | — | Account identifier |
| ClaimType | text | False | — | Claim type |
| ClaimValue | text | False | — | Claim value |

**Constraints**

- `FK_AspNetUserClaims_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `PK_AspNetUserClaims` — `PRIMARY KEY ("Id")`.

**Indexes**

- `CREATE INDEX "IX_AspNetUserClaims_UserId" ON public."AspNetUserClaims" USING btree ("UserId")`.
- `CREATE UNIQUE INDEX "PK_AspNetUserClaims" ON public."AspNetUserClaims" USING btree ("Id")`.

## public.AspNetUserLogins

External login provider links. SteamIRL currently uses local login.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| LoginProvider | text | True | — | Login provider |
| ProviderKey | text | True | — | Account identifier at the provider |
| ProviderDisplayName | text | False | — | Provider display name |
| UserId | uuid | True | — | Account identifier |

**Constraints**

- `FK_AspNetUserLogins_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `PK_AspNetUserLogins` — `PRIMARY KEY ("LoginProvider", "ProviderKey")`.

**Indexes**

- `CREATE INDEX "IX_AspNetUserLogins_UserId" ON public."AspNetUserLogins" USING btree ("UserId")`.
- `CREATE UNIQUE INDEX "PK_AspNetUserLogins" ON public."AspNetUserLogins" USING btree ("LoginProvider", "ProviderKey")`.

## public.AspNetUserRoles

Account membership in an application role.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| UserId | uuid | True | — | Account identifier |
| RoleId | uuid | True | — | Application role |

**Constraints**

- `FK_AspNetUserRoles_AspNetRoles_RoleId` — `FOREIGN KEY ("RoleId") REFERENCES "AspNetRoles"("Id") ON DELETE CASCADE`.
- `FK_AspNetUserRoles_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `PK_AspNetUserRoles` — `PRIMARY KEY ("UserId", "RoleId")`.

**Indexes**

- `CREATE INDEX "IX_AspNetUserRoles_RoleId" ON public."AspNetUserRoles" USING btree ("RoleId")`.
- `CREATE UNIQUE INDEX "PK_AspNetUserRoles" ON public."AspNetUserRoles" USING btree ("UserId", "RoleId")`.

## public.AspNetUserTokens

Private Identity tokens scoped to an account and provider.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| UserId | uuid | True | — | Account identifier |
| LoginProvider | text | True | — | Login provider |
| Name | text | True | — | Token name within the account and provider |
| Value | text | False | — | Private Identity token value |

**Constraints**

- `FK_AspNetUserTokens_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `PK_AspNetUserTokens` — `PRIMARY KEY ("UserId", "LoginProvider", "Name")`.

**Indexes**

- `CREATE UNIQUE INDEX "PK_AspNetUserTokens" ON public."AspNetUserTokens" USING btree ("UserId", "LoginProvider", "Name")`.

## public.AspNetUsers

Private ASP.NET Core Identity account and authentication state (US01).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| CreatedAt | timestamp with time zone | True | — | Creation time |
| UserName | character varying(256) | False | — | Internal Identity login name |
| NormalizedUserName | character varying(256) | False | — | Unique lookup value for a supplied login name |
| Email | character varying(256) | False | — | Private address used for sign-in |
| NormalizedEmail | character varying(256) | False | — | Unique lookup value for a supplied email |
| EmailConfirmed | boolean | True | — | Email confirmation flag |
| PasswordHash | text | False | — | Encoded password hash managed by Identity |
| SecurityStamp | text | False | — | Identity security state marker |
| ConcurrencyStamp | text | False | — | Identity optimistic concurrency token |
| PhoneNumber | text | False | — | Optional Identity field. The UI currently collects no phone number. |
| PhoneNumberConfirmed | boolean | True | — | Phone confirmation flag |
| TwoFactorEnabled | boolean | True | — | Two-factor authentication flag |
| LockoutEnd | timestamp with time zone | False | — | End of sign-in lockout |
| LockoutEnabled | boolean | True | — | Whether Identity can lock this account |
| AccessFailedCount | integer | True | — | Failed sign-in counter |

**Constraints**

- `PK_AspNetUsers` — `PRIMARY KEY ("Id")`.

**Indexes**

- `CREATE UNIQUE INDEX "EmailIndex" ON public."AspNetUsers" USING btree ("NormalizedEmail")`.
- `CREATE UNIQUE INDEX "PK_AspNetUsers" ON public."AspNetUsers" USING btree ("Id")`.
- `CREATE UNIQUE INDEX "UserNameIndex" ON public."AspNetUsers" USING btree ("NormalizedUserName")`.

## public.__EFMigrationsHistory

EF Core record of applied migrations.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| MigrationId | character varying(150) | True | — | Applied migration identifier |
| ProductVersion | character varying(32) | True | — | EF Core version that recorded the migration |

**Constraints**

- `PK___EFMigrationsHistory` — `PRIMARY KEY ("MigrationId")`.

**Indexes**

- `CREATE UNIQUE INDEX "PK___EFMigrationsHistory" ON public."__EFMigrationsHistory" USING btree ("MigrationId")`.

## public.activities

Sports catalogue and publication status (US03).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| id | uuid | True | — | Record identifier |
| slug | character varying(80) | True | — | Unique activity slug using lowercase Latin letters and single hyphens between words |
| name | character varying(120) | True | — | Name |
| description | character varying(2000) | True | — | Description |
| banner_url | character varying(1000) | True | ''::character varying | Activity banner URL |
| category | character varying(80) | True | ''::character varying | Activity category label |
| creator_id | uuid | False | — | Submitting account, NULL for seeded catalogue entries |
| photo_urls_json | jsonb | True | '[]'::jsonb | Ordered JSON array of up to four distinct HTTPS photo URLs |
| video_url | character varying(1000) | True | ''::character varying | Optional activity video URL |
| is_removed | boolean | True | false | Whether the activity is hidden from the public catalogue |
| removal_reason | character varying(1000) | True | ''::character varying | Reason for removal |
| removed_at | timestamp with time zone | False | — | Time of removal |
| removed_by_id | uuid | False | — | Account that removed the activity |

**Constraints**

- `FK_activities_AspNetUsers_creator_id` — `FOREIGN KEY (creator_id) REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_activities_AspNetUsers_removed_by_id` — `FOREIGN KEY (removed_by_id) REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `PK_activities` — `PRIMARY KEY (id)`.
- `ck_activities_slug` — `CHECK (((slug)::text ~ '^[a-z]+(-[a-z]+)*$'::text))`.

**Indexes**

- `CREATE INDEX "IX_activities_creator_id" ON public.activities USING btree (creator_id)`.
- `CREATE INDEX "IX_activities_removed_by_id" ON public.activities USING btree (removed_by_id)`.
- `CREATE UNIQUE INDEX "IX_activities_slug" ON public.activities USING btree (slug)`.
- `CREATE UNIQUE INDEX "PK_activities" ON public.activities USING btree (id)`.

## public.activity_submission_decisions

Final moderation decision for an activity proposal.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| SubmissionId | uuid | True | — | Proposal under review |
| ModeratorId | uuid | True | — | Account making the decision |
| Action | character varying(20) | True | — | Approve or Reject |
| Reason | character varying(1000) | True | — | Report category or explanation of a moderation decision |
| DecidedAt | timestamp with time zone | True | — | Decision time |

**Constraints**

- `FK_activity_submission_decisions_AspNetUsers_ModeratorId` — `FOREIGN KEY ("ModeratorId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_activity_submission_decisions_activity_submissions_Submissi~` — `FOREIGN KEY ("SubmissionId") REFERENCES activity_submissions("Id") ON DELETE RESTRICT`.
- `PK_activity_submission_decisions` — `PRIMARY KEY ("Id")`.
- `ck_activity_submission_decision_action` — `CHECK ((("Action")::text = ANY ((ARRAY['Approve'::character varying, 'Reject'::character varying])::text[])))`.
- `ck_activity_submission_decision_reason` — `CHECK ((length(TRIM(BOTH FROM "Reason")) >= 10))`.

**Indexes**

- `CREATE INDEX "IX_activity_submission_decisions_ModeratorId" ON public.activity_submission_decisions USING btree ("ModeratorId")`.
- `CREATE UNIQUE INDEX "IX_activity_submission_decisions_SubmissionId" ON public.activity_submission_decisions USING btree ("SubmissionId")`.
- `CREATE UNIQUE INDEX "PK_activity_submission_decisions" ON public.activity_submission_decisions USING btree ("Id")`.

## public.activity_submissions

Proposed catalogue entries. Each proposal retains its original content.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| AuthorId | uuid | True | — | Account submitting a proposal or report |
| Name | character varying(120) | True | — | Name |
| Slug | character varying(80) | True | — | Proposed slug. One pending proposal per author and slug. |
| Category | character varying(80) | True | — | Activity category label |
| Description | character varying(2000) | True | — | Description |
| BannerUrl | character varying(1000) | True | — | Required HTTPS banner URL for a proposal |
| VideoUrl | character varying(1000) | True | — | Optional HTTPS video URL |
| PhotoUrlsJson | jsonb | True | — | Ordered JSON array of up to four distinct HTTPS photo URLs |
| State | character varying(16) | True | — | Pending, Approved or Rejected |
| SubmittedAt | timestamp with time zone | True | — | Server time of submission |

**Constraints**

- `FK_activity_submissions_AspNetUsers_AuthorId` — `FOREIGN KEY ("AuthorId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `PK_activity_submissions` — `PRIMARY KEY ("Id")`.
- `ck_activity_submission_state` — `CHECK ((("State")::text = ANY ((ARRAY['Pending'::character varying, 'Approved'::character varying, 'Rejected'::character varying])::text[])))`.

**Indexes**

- `CREATE UNIQUE INDEX "IX_activity_submissions_AuthorId_Slug" ON public.activity_submissions USING btree ("AuthorId", "Slug") WHERE (("State")::text = 'Pending'::text)`.
- `CREATE INDEX "IX_activity_submissions_AuthorId_SubmittedAt" ON public.activity_submissions USING btree ("AuthorId", "SubmittedAt")`.
- `CREATE INDEX "IX_activity_submissions_State_SubmittedAt" ON public.activity_submissions USING btree ("State", "SubmittedAt")`.
- `CREATE UNIQUE INDEX "PK_activity_submissions" ON public.activity_submissions USING btree ("Id")`.

## public.content_reports

Private report targeting exactly one venue or game (US13).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| AuthorId | uuid | True | — | Account submitting a proposal or report |
| LocationId | uuid | False | — | Venue |
| SessionId | uuid | False | — | Game invitation |
| Reason | character varying(20) | True | — | Report category or explanation of a moderation decision |
| Details | character varying(2000) | True | — | Private report details |
| State | character varying(16) | True | — | Open, Resolved or Dismissed |
| SubmittedAt | timestamp with time zone | True | — | Server time of submission |

**Constraints**

- `FK_content_reports_AspNetUsers_AuthorId` — `FOREIGN KEY ("AuthorId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_content_reports_locations_LocationId` — `FOREIGN KEY ("LocationId") REFERENCES locations("Id") ON DELETE RESTRICT`.
- `FK_content_reports_sessions_SessionId` — `FOREIGN KEY ("SessionId") REFERENCES sessions("Id") ON DELETE RESTRICT`.
- `PK_content_reports` — `PRIMARY KEY ("Id")`.
- `ck_report_reason` — `CHECK ((("Reason")::text = ANY ((ARRAY['Inaccurate'::character varying, 'Spam'::character varying, 'Abuse'::character varying, 'AccessIssue'::character varying, 'Safety'::character varying, 'Other'::character varying])::text[])))`.
- `ck_report_state` — `CHECK ((("State")::text = ANY ((ARRAY['Open'::character varying, 'Resolved'::character varying, 'Dismissed'::character varying])::text[])))`.
- `ck_report_target` — `CHECK ((("LocationId" IS NOT NULL) <> ("SessionId" IS NOT NULL)))`.

**Indexes**

- `CREATE UNIQUE INDEX "IX_content_reports_AuthorId_LocationId_Reason" ON public.content_reports USING btree ("AuthorId", "LocationId", "Reason") WHERE ((("State")::text = 'Open'::text) AND ("LocationId" IS NOT NULL))`.
- `CREATE UNIQUE INDEX "IX_content_reports_AuthorId_SessionId_Reason" ON public.content_reports USING btree ("AuthorId", "SessionId", "Reason") WHERE ((("State")::text = 'Open'::text) AND ("SessionId" IS NOT NULL))`.
- `CREATE INDEX "IX_content_reports_AuthorId_SubmittedAt" ON public.content_reports USING btree ("AuthorId", "SubmittedAt")`.
- `CREATE INDEX "IX_content_reports_LocationId" ON public.content_reports USING btree ("LocationId")`.
- `CREATE INDEX "IX_content_reports_SessionId" ON public.content_reports USING btree ("SessionId")`.
- `CREATE INDEX "IX_content_reports_State_SubmittedAt" ON public.content_reports USING btree ("State", "SubmittedAt")`.
- `CREATE UNIQUE INDEX "PK_content_reports" ON public.content_reports USING btree ("Id")`.

## public.idempotency_requests

Command outcome for safe retries within 24 hours.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| UserId | uuid | True | — | Account identifier |
| Key | character varying(128) | True | — | Client retry key scoped to the account |
| Operation | character varying(100) | True | — | Command type |
| RequestHash | character varying(64) | True | — | SHA-256 digest of the serialised command payload |
| ResponseJson | jsonb | True | — | Original JSON response for a retry |
| ContentType | character varying(80) | True | — | Original response media type |
| ResourceLocation | character varying(200) | False | — | Optional URI of the created resource |
| ResponseStatus | integer | True | — | Original HTTP status code |
| CreatedAt | timestamp with time zone | True | — | Creation time |
| ExpiresAt | timestamp with time zone | True | — | End of the 24-hour retry window |

**Constraints**

- `FK_idempotency_requests_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `PK_idempotency_requests` — `PRIMARY KEY ("Id")`.

**Indexes**

- `CREATE INDEX "IX_idempotency_requests_ExpiresAt" ON public.idempotency_requests USING btree ("ExpiresAt")`.
- `CREATE UNIQUE INDEX "IX_idempotency_requests_UserId_Key" ON public.idempotency_requests USING btree ("UserId", "Key")`.
- `CREATE UNIQUE INDEX "PK_idempotency_requests" ON public.idempotency_requests USING btree ("Id")`.

## public.location_activities

Venue and activity link. Disabling a link preserves references from past games.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| LocationId | uuid | True | — | Venue |
| ActivityId | uuid | True | — | Catalogue activity |
| IsEnabled | boolean | True | true | Whether the venue supports this activity |

**Constraints**

- `FK_location_activities_activities_ActivityId` — `FOREIGN KEY ("ActivityId") REFERENCES activities(id) ON DELETE RESTRICT`.
- `FK_location_activities_locations_LocationId` — `FOREIGN KEY ("LocationId") REFERENCES locations("Id") ON DELETE RESTRICT`.
- `PK_location_activities` — `PRIMARY KEY ("LocationId", "ActivityId")`.

**Indexes**

- `CREATE INDEX "IX_location_activities_ActivityId_LocationId" ON public.location_activities USING btree ("ActivityId", "LocationId")`.
- `CREATE UNIQUE INDEX "PK_location_activities" ON public.location_activities USING btree ("LocationId", "ActivityId")`.

## public.location_submissions

New venue or correction submitted for review (US05–06).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| AuthorId | uuid | True | — | Account submitting a proposal or report |
| LocationId | uuid | True | — | Venue |
| Kind | character varying(16) | True | — | New or Correction |
| State | character varying(16) | True | — | Pending, Approved or Rejected |
| BaseRevision | bigint | True | — | Venue revision used to prepare the proposal |
| Fingerprint | character varying(64) | True | — | Digest used to detect duplicate venue proposals |
| Name | character varying(200) | True | — | Name |
| Description | character varying(4000) | True | — | Description |
| Address | character varying(300) | True | — | Venue address or landmark |
| Latitude | numeric(9,6) | True | — | Venue latitude in degrees, from −90 to 90 |
| Longitude | numeric(9,6) | True | — | Venue longitude in degrees, from −180 to 180 |
| SourceUrl | character varying(1000) | True | — | Optional HTTPS source for venue information |
| CoordinateNote | character varying(500) | True | — | Precision of the map point and nearby landmarks |
| AccessNotes | character varying(2000) | True | — | Access conditions and available equipment |
| Evidence | character varying(2000) | True | — | Private supporting information for the author and moderator |
| OriginalDataJson | jsonb | True | — | Prior venue snapshot for a correction, JSON null for a new venue |
| SubmittedAt | timestamp with time zone | True | — | Server time of submission |

**Constraints**

- `FK_location_submissions_AspNetUsers_AuthorId` — `FOREIGN KEY ("AuthorId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_location_submissions_locations_LocationId` — `FOREIGN KEY ("LocationId") REFERENCES locations("Id") ON DELETE RESTRICT`.
- `PK_location_submissions` — `PRIMARY KEY ("Id")`.
- `ck_submission_coordinates` — `CHECK (((("Latitude" >= ('-90'::integer)::numeric) AND ("Latitude" <= (90)::numeric)) AND (("Longitude" >= ('-180'::integer)::numeric) AND ("Longitude" <= (180)::numeric))))`.
- `ck_submission_kind` — `CHECK ((("Kind")::text = ANY ((ARRAY['New'::character varying, 'Correction'::character varying])::text[])))`.
- `ck_submission_revision` — `CHECK (("BaseRevision" >= 1))`.
- `ck_submission_state` — `CHECK ((("State")::text = ANY ((ARRAY['Pending'::character varying, 'Approved'::character varying, 'Rejected'::character varying])::text[])))`.

**Indexes**

- `CREATE UNIQUE INDEX "IX_location_submissions_AuthorId_Fingerprint" ON public.location_submissions USING btree ("AuthorId", "Fingerprint") WHERE (("State")::text = 'Pending'::text)`.
- `CREATE INDEX "IX_location_submissions_AuthorId_SubmittedAt" ON public.location_submissions USING btree ("AuthorId", "SubmittedAt")`.
- `CREATE UNIQUE INDEX "IX_location_submissions_Fingerprint" ON public.location_submissions USING btree ("Fingerprint") WHERE ((("Kind")::text = 'New'::text) AND (("State")::text = 'Approved'::text))`.
- `CREATE INDEX "IX_location_submissions_LocationId" ON public.location_submissions USING btree ("LocationId")`.
- `CREATE INDEX "IX_location_submissions_State_SubmittedAt" ON public.location_submissions USING btree ("State", "SubmittedAt")`.
- `CREATE UNIQUE INDEX "PK_location_submissions" ON public.location_submissions USING btree ("Id")`.

## public.locations

Current venue details, review status and revision (US03, US05, US06, US14).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| Name | character varying(200) | True | — | Name |
| Description | character varying(4000) | True | — | Description |
| Address | character varying(300) | True | — | Venue address or landmark |
| Latitude | numeric(9,6) | True | — | Venue latitude in degrees, from −90 to 90 |
| Longitude | numeric(9,6) | True | — | Venue longitude in degrees, from −180 to 180 |
| ApprovalStatus | character varying(16) | True | — | Pending, Approved, Rejected or Removed |
| UpdatedAt | timestamp with time zone | True | — | Last modification time |
| SourceUrl | character varying(1000) | True | — | Optional HTTPS source for venue information |
| SourceCheckedAt | timestamp with time zone | True | — | Recorded time of the source check |
| CoordinateNote | character varying(500) | True | — | Precision of the map point and nearby landmarks |
| AccessNotes | character varying(2000) | True | — | Access conditions and available equipment |
| Revision | bigint | True | 1 | Current venue revision, starting at 1 |

**Constraints**

- `PK_locations` — `PRIMARY KEY ("Id")`.
- `ck_location_latitude` — `CHECK ((("Latitude" >= ('-90'::integer)::numeric) AND ("Latitude" <= (90)::numeric)))`.
- `ck_location_longitude` — `CHECK ((("Longitude" >= ('-180'::integer)::numeric) AND ("Longitude" <= (180)::numeric)))`.
- `ck_location_name` — `CHECK ((length(TRIM(BOTH FROM "Name")) > 0))`.
- `ck_location_revision` — `CHECK (("Revision" >= 1))`.
- `ck_location_status` — `CHECK ((("ApprovalStatus")::text = ANY ((ARRAY['Pending'::character varying, 'Approved'::character varying, 'Rejected'::character varying, 'Removed'::character varying])::text[])))`.

**Indexes**

- `CREATE INDEX "IX_locations_ApprovalStatus_Name_Id" ON public.locations USING btree ("ApprovalStatus", "Name", "Id")`.
- `CREATE UNIQUE INDEX "PK_locations" ON public.locations USING btree ("Id")`.

## public.moderation_decisions

Final decision and immutable audit snapshots for a venue submission or report (US14).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| ModeratorId | uuid | True | — | Account making the decision |
| SubmissionId | uuid | False | — | Proposal under review |
| ReportId | uuid | False | — | Report under review |
| Action | character varying(20) | True | — | Approve or Reject for proposals, Resolve, Dismiss or RemoveContent for reports |
| Reason | character varying(1000) | True | — | Report category or explanation of a moderation decision |
| BeforeJson | jsonb | True | — | Private audit snapshot before the decision |
| AfterJson | jsonb | True | — | Private audit snapshot after the decision |
| AffectedSessions | integer | True | — | Number of active games cancelled by the decision |
| DecidedAt | timestamp with time zone | True | — | Decision time |

**Constraints**

- `FK_moderation_decisions_AspNetUsers_ModeratorId` — `FOREIGN KEY ("ModeratorId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_moderation_decisions_content_reports_ReportId` — `FOREIGN KEY ("ReportId") REFERENCES content_reports("Id") ON DELETE RESTRICT`.
- `FK_moderation_decisions_location_submissions_SubmissionId` — `FOREIGN KEY ("SubmissionId") REFERENCES location_submissions("Id") ON DELETE RESTRICT`.
- `PK_moderation_decisions` — `PRIMARY KEY ("Id")`.
- `ck_decision_action` — `CHECK (((("SubmissionId" IS NOT NULL) AND (("Action")::text = ANY ((ARRAY['Approve'::character varying, 'Reject'::character varying])::text[]))) OR (("ReportId" IS NOT NULL) AND (("Action")::text = ANY ((ARRAY['Resolve'::character varying, 'Dismiss'::character varying, 'RemoveContent'::character varying])::text[])))))`.
- `ck_decision_reason` — `CHECK ((length(TRIM(BOTH FROM "Reason")) >= 10))`.
- `ck_decision_target` — `CHECK ((("SubmissionId" IS NOT NULL) <> ("ReportId" IS NOT NULL)))`.

**Indexes**

- `CREATE INDEX "IX_moderation_decisions_ModeratorId" ON public.moderation_decisions USING btree ("ModeratorId")`.
- `CREATE UNIQUE INDEX "IX_moderation_decisions_ReportId" ON public.moderation_decisions USING btree ("ReportId") WHERE ("ReportId" IS NOT NULL)`.
- `CREATE UNIQUE INDEX "IX_moderation_decisions_SubmissionId" ON public.moderation_decisions USING btree ("SubmissionId") WHERE ("SubmissionId" IS NOT NULL)`.
- `CREATE UNIQUE INDEX "PK_moderation_decisions" ON public.moderation_decisions USING btree ("Id")`.

## public.participations

A player response to an invitation (US10). Attendance requires separate evidence.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| SessionId | uuid | True | — | Game invitation |
| UserId | uuid | True | — | Account identifier |
| JoinedAt | timestamp with time zone | True | — | Time of the latest join |
| LeftAt | timestamp with time zone | False | — | Time of withdrawal, NULL for an active response |

**Constraints**

- `FK_participations_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_participations_sessions_SessionId` — `FOREIGN KEY ("SessionId") REFERENCES sessions("Id") ON DELETE RESTRICT`.
- `PK_participations` — `PRIMARY KEY ("SessionId", "UserId")`.
- `ck_participation_time` — `CHECK ((("LeftAt" IS NULL) OR ("LeftAt" >= "JoinedAt")))`.

**Indexes**

- `CREATE INDEX "IX_participations_UserId_LeftAt" ON public.participations USING btree ("UserId", "LeftAt")`.
- `CREATE UNIQUE INDEX "PK_participations" ON public.participations USING btree ("SessionId", "UserId")`.

## public.profile_comments

Comments on public profiles with separate references to author and owner.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| id | uuid | True | — | Record identifier |
| profile_user_id | uuid | True | — | Owner of the profile receiving the comment |
| author_id | uuid | True | — | Account that wrote the comment |
| body | character varying(500) | True | — | Comment text, 1–500 characters after trimming |
| created_at | timestamp with time zone | True | — | Comment creation time |

**Constraints**

- `FK_profile_comments_AspNetUsers_author_id` — `FOREIGN KEY (author_id) REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `FK_profile_comments_public_profiles_profile_user_id` — `FOREIGN KEY (profile_user_id) REFERENCES public_profiles("UserId") ON DELETE CASCADE`.
- `PK_profile_comments` — `PRIMARY KEY (id)`.

**Indexes**

- `CREATE INDEX "IX_profile_comments_author_id" ON public.profile_comments USING btree (author_id)`.
- `CREATE INDEX "IX_profile_comments_profile_user_id_created_at_id" ON public.profile_comments USING btree (profile_user_id, created_at, id)`.
- `CREATE UNIQUE INDEX "PK_profile_comments" ON public.profile_comments USING btree (id)`.

## public.public_profiles

Public display name and appearance settings (US02).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| UserId | uuid | True | — | Account identifier |
| DisplayName | character varying(60) | True | — | Public display name, 2–60 characters after trimming |
| AvatarUrl | character varying(1000) | True | ''::character varying | HTTPS avatar URL or empty string |
| BackgroundUrl | character varying(1000) | True | ''::character varying | HTTPS profile background URL or empty string |
| ThemeColor | character varying(7) | True | '#d5f37c'::character varying | Profile colour in #RRGGBB format |

**Constraints**

- `FK_public_profiles_AspNetUsers_UserId` — `FOREIGN KEY ("UserId") REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `PK_public_profiles` — `PRIMARY KEY ("UserId")`.

**Indexes**

- `CREATE UNIQUE INDEX "PK_public_profiles" ON public.public_profiles USING btree ("UserId")`.

## public.sessions

Game invitation, time window and capacity for additional players (US08–11).

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| Id | uuid | True | — | Record identifier |
| LocationId | uuid | True | — | Venue |
| ActivityId | uuid | True | — | Catalogue activity |
| OrganiserId | uuid | True | — | Account organising the game |
| Kind | character varying(16) | True | — | Planned or Immediate |
| SkillLevel | character varying(16) | True | — | Beginner, Intermediate or Advanced |
| EquipmentStatus | character varying(20) | True | — | BallAvailable, BallNeeded or NotSpecified |
| Capacity | integer | True | — | Additional players requested, from 1 to 30 |
| StartsAt | timestamp with time zone | True | — | Game start |
| EndsAt | timestamp with time zone | True | — | Game end, strictly after the start |
| CancelledAt | timestamp with time zone | False | — | Cancellation time, NULL while uncancelled |
| CreatedAt | timestamp with time zone | True | — | Creation time |
| UpdatedAt | timestamp with time zone | True | — | Last modification time |
| CancellationReason | character varying(1000) | False | — | Public reason for cancellation without private report details |

**Constraints**

- `FK_sessions_AspNetUsers_OrganiserId` — `FOREIGN KEY ("OrganiserId") REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `FK_sessions_location_activities_LocationId_ActivityId` — `FOREIGN KEY ("LocationId", "ActivityId") REFERENCES location_activities("LocationId", "ActivityId") ON DELETE RESTRICT`.
- `PK_sessions` — `PRIMARY KEY ("Id")`.
- `ck_session_capacity` — `CHECK ((("Capacity" >= 1) AND ("Capacity" <= 30)))`.
- `ck_session_equipment` — `CHECK ((("EquipmentStatus")::text = ANY ((ARRAY['NotSpecified'::character varying, 'BallAvailable'::character varying, 'BallNeeded'::character varying])::text[])))`.
- `ck_session_kind` — `CHECK ((("Kind")::text = ANY ((ARRAY['Planned'::character varying, 'Immediate'::character varying])::text[])))`.
- `ck_session_level` — `CHECK ((("SkillLevel")::text = ANY ((ARRAY['Beginner'::character varying, 'Intermediate'::character varying, 'Advanced'::character varying])::text[])))`.
- `ck_session_time` — `CHECK (("EndsAt" > "StartsAt"))`.

**Indexes**

- `CREATE INDEX "IX_sessions_ActivityId_EndsAt" ON public.sessions USING btree ("ActivityId", "EndsAt")`.
- `CREATE INDEX "IX_sessions_LocationId_ActivityId" ON public.sessions USING btree ("LocationId", "ActivityId")`.
- `CREATE INDEX "IX_sessions_LocationId_EndsAt" ON public.sessions USING btree ("LocationId", "EndsAt")`.
- `CREATE INDEX "IX_sessions_OrganiserId_CreatedAt" ON public.sessions USING btree ("OrganiserId", "CreatedAt")`.
- `CREATE UNIQUE INDEX "PK_sessions" ON public.sessions USING btree ("Id")`.

## public.store_events

Storefront announcement. The API reads entry 1 and allows moderators to change its image.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| id | integer | True | — | Record identifier |
| kicker | character varying(60) | True | — | Short announcement label |
| title | character varying(200) | True | — | Announcement title |
| description | character varying(500) | True | — | Description |
| image_url | character varying(1000) | True | — | HTTPS announcement image URL or empty string |
| updated_at | timestamp with time zone | True | — | Last modification time |
| updated_by_id | uuid | False | — | Moderator who last updated the announcement |

**Constraints**

- `FK_store_events_AspNetUsers_updated_by_id` — `FOREIGN KEY (updated_by_id) REFERENCES "AspNetUsers"("Id") ON DELETE RESTRICT`.
- `PK_store_events` — `PRIMARY KEY (id)`.

**Indexes**

- `CREATE INDEX "IX_store_events_updated_by_id" ON public.store_events USING btree (updated_by_id)`.
- `CREATE UNIQUE INDEX "PK_store_events" ON public.store_events USING btree (id)`.

## public.submission_activities

Sports proposed in a venue submission.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| SubmissionId | uuid | True | — | Proposal under review |
| ActivityId | uuid | True | — | Catalogue activity |

**Constraints**

- `FK_submission_activities_activities_ActivityId` — `FOREIGN KEY ("ActivityId") REFERENCES activities(id) ON DELETE RESTRICT`.
- `FK_submission_activities_location_submissions_SubmissionId` — `FOREIGN KEY ("SubmissionId") REFERENCES location_submissions("Id") ON DELETE RESTRICT`.
- `PK_submission_activities` — `PRIMARY KEY ("SubmissionId", "ActivityId")`.

**Indexes**

- `CREATE INDEX "IX_submission_activities_ActivityId" ON public.submission_activities USING btree ("ActivityId")`.
- `CREATE UNIQUE INDEX "PK_submission_activities" ON public.submission_activities USING btree ("SubmissionId", "ActivityId")`.

## public.user_library_activities

Activities saved by an account. A new library starts empty.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| user_id | uuid | True | — | Account identifier |
| activity_id | uuid | True | — | Activity identifier |
| added_at | timestamp with time zone | True | — | Time the account added the activity to its library |

**Constraints**

- `FK_user_library_activities_AspNetUsers_user_id` — `FOREIGN KEY (user_id) REFERENCES "AspNetUsers"("Id") ON DELETE CASCADE`.
- `FK_user_library_activities_activities_activity_id` — `FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE RESTRICT`.
- `PK_user_library_activities` — `PRIMARY KEY (user_id, activity_id)`.

**Indexes**

- `CREATE UNIQUE INDEX "PK_user_library_activities" ON public.user_library_activities USING btree (user_id, activity_id)`.
- `CREATE INDEX ix_user_library_activities_activity_id ON public.user_library_activities USING btree (activity_id)`.

## reporting.account_directory

Restricted report with fully masked email and public display name.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| user_id | uuid | False | — | Account identifier |
| display_name | character varying(60) | False | — | Public display name |
| email_masked | text | False | — | Fixed mask for a supplied email, NULL for a missing email |

## reporting.location_catalogue

Approved venues and enabled activity links.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| location_id | uuid | False | — | Venue identifier |
| location_name | character varying(200) | False | — | Venue name |
| address | character varying(300) | False | — | Venue address or landmark |
| latitude | numeric(9,6) | False | — | Venue latitude in degrees, from −90 to 90 |
| longitude | numeric(9,6) | False | — | Venue longitude in degrees, from −180 to 180 |
| updated_at | timestamp with time zone | False | — | Last modification time |
| activity_id | uuid | False | — | Activity identifier |
| activity_slug | character varying(80) | False | — | Activity slug |
| activity_name | character varying(120) | False | — | Activity name |

## reporting.session_overview

Invitations, active responses and status calculated at query time.

| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |
| --- | --- | --- | --- | --- |
| session_id | uuid | False | — | Invitation identifier |
| location_id | uuid | False | — | Venue identifier |
| location_name | character varying(200) | False | — | Venue name |
| activity_slug | character varying(80) | False | — | Activity slug |
| kind | character varying(16) | False | — | Planned or Immediate |
| additional_capacity | integer | False | — | Number of places for additional players |
| active_participants | integer | False | — | Number of responses with no withdrawal time |
| remaining_places | integer | False | — | Available additional places, with a minimum of zero |
| starts_at | timestamp with time zone | False | — | Start time |
| ends_at | timestamp with time zone | False | — | End time |
| status | text | False | — | Status in order of precedence (Cancelled, Expired, Full, Open) |
