# SteamIRL logical schema

Each relationship label lists the foreign key columns on the child side. A solid line means that the foreign key forms part of the child primary key. A dashed line indicates a separate reference. Multiple PK columns form one composite key.

An account has at most one public profile. The library, venue activities, proposed activities and participations use link tables. A game references a valid venue and activity pair. The two optional targets of a report or moderation decision are mutually exclusive under a CHECK constraint.

```mermaid
erDiagram
    AspNetRoles ||..o{ AspNetRoleClaims : "RoleId"
    AspNetUsers ||..o{ AspNetUserClaims : "UserId"
    AspNetUsers ||..o{ AspNetUserLogins : "UserId"
    AspNetRoles ||--o{ AspNetUserRoles : "RoleId"
    AspNetUsers ||--o{ AspNetUserRoles : "UserId"
    AspNetUsers ||--o{ AspNetUserTokens : "UserId"
    AspNetUsers |o..o{ activities : "creator_id"
    AspNetUsers |o..o{ activities : "removed_by_id"
    AspNetUsers ||..o{ activity_submission_decisions : "ModeratorId"
    activity_submissions ||..o| activity_submission_decisions : "SubmissionId"
    AspNetUsers ||..o{ activity_submissions : "AuthorId"
    AspNetUsers ||..o{ content_reports : "AuthorId"
    locations |o..o{ content_reports : "LocationId"
    sessions |o..o{ content_reports : "SessionId"
    AspNetUsers ||..o{ idempotency_requests : "UserId"
    activities ||--o{ location_activities : "ActivityId"
    locations ||--o{ location_activities : "LocationId"
    AspNetUsers ||..o{ location_submissions : "AuthorId"
    locations ||..o{ location_submissions : "LocationId"
    AspNetUsers ||..o{ moderation_decisions : "ModeratorId"
    content_reports |o..o| moderation_decisions : "ReportId"
    location_submissions |o..o| moderation_decisions : "SubmissionId"
    AspNetUsers ||--o{ participations : "UserId"
    sessions ||--o{ participations : "SessionId"
    AspNetUsers ||..o{ profile_comments : "author_id"
    public_profiles ||..o{ profile_comments : "profile_user_id"
    AspNetUsers ||--o| public_profiles : "UserId"
    AspNetUsers ||..o{ sessions : "OrganiserId"
    location_activities ||..o{ sessions : "LocationId, ActivityId"
    AspNetUsers |o..o{ store_events : "updated_by_id"
    activities ||--o{ submission_activities : "ActivityId"
    location_submissions ||--o{ submission_activities : "SubmissionId"
    AspNetUsers ||--o{ user_library_activities : "user_id"
    activities ||--o{ user_library_activities : "activity_id"
    AspNetRoleClaims {
        integer Id PK
        uuid RoleId FK
    }
    AspNetRoles {
        uuid Id PK
    }
    AspNetUserClaims {
        integer Id PK
        uuid UserId FK
    }
    AspNetUserLogins {
        text LoginProvider PK
        text ProviderKey PK
        uuid UserId FK
    }
    AspNetUserRoles {
        uuid UserId PK, FK
        uuid RoleId PK, FK
    }
    AspNetUserTokens {
        uuid UserId PK, FK
        text LoginProvider PK
        text Name PK
    }
    AspNetUsers {
        uuid Id PK
    }
    activities {
        uuid id PK
        uuid creator_id FK
        uuid removed_by_id FK
    }
    activity_submission_decisions {
        uuid Id PK
        uuid SubmissionId FK
        uuid ModeratorId FK
    }
    activity_submissions {
        uuid Id PK
        uuid AuthorId FK
    }
    content_reports {
        uuid Id PK
        uuid AuthorId FK
        uuid LocationId FK
        uuid SessionId FK
    }
    idempotency_requests {
        uuid Id PK
        uuid UserId FK
    }
    location_activities {
        uuid LocationId PK, FK
        uuid ActivityId PK, FK
    }
    location_submissions {
        uuid Id PK
        uuid AuthorId FK
        uuid LocationId FK
    }
    locations {
        uuid Id PK
    }
    moderation_decisions {
        uuid Id PK
        uuid ModeratorId FK
        uuid SubmissionId FK
        uuid ReportId FK
    }
    participations {
        uuid SessionId PK, FK
        uuid UserId PK, FK
    }
    profile_comments {
        uuid id PK
        uuid profile_user_id FK
        uuid author_id FK
    }
    public_profiles {
        uuid UserId PK, FK
    }
    sessions {
        uuid Id PK
        uuid LocationId FK
        uuid ActivityId FK
        uuid OrganiserId FK
    }
    store_events {
        integer id PK
        uuid updated_by_id FK
    }
    submission_activities {
        uuid SubmissionId PK, FK
        uuid ActivityId PK, FK
    }
    user_library_activities {
        uuid user_id PK, FK
        uuid activity_id PK, FK
    }
```

The migration journal `__EFMigrationsHistory` records schema versions. The three reporting views read existing rows. `account_directory` joins private accounts to public profiles and masks email. `location_catalogue` joins venues to enabled sports. `session_overview` adds game and participation data to calculate available places and status.

The [data dictionary](data-dictionary.md) contains the full columns, keys, constraints and indexes. The [normalisation analysis](normalization.md) explains the functional dependencies.
