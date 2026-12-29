param([string]$Psql = 'psql', [string]$OutputDirectory = 'docs')
$ErrorActionPreference='Stop'
$raw = & $Psql -X --no-password -v ON_ERROR_STOP=1 -At -f database/describe.sql
if ($LASTEXITCODE -ne 0) { throw 'Cannot read schema metadata. No document was changed.' }
$tables = ($raw -join "`n") | ConvertFrom-Json
$purpose = @{
    activity_submissions = 'Proposed catalogue entries. Each proposal retains its original content.'
    activity_submission_decisions = 'Final moderation decision for an activity proposal.'
    profile_comments = 'Comments on public profiles with separate references to author and owner.'
    store_events = 'Storefront announcement. The API reads entry 1 and allows moderators to change its image.'
    activities = 'Sports catalogue and publication status (US03).'
    locations = 'Current venue details, review status and revision (US03, US05, US06, US14).'
    location_activities = 'Venue and activity link. Disabling a link preserves references from past games.'
    sessions = 'Game invitation, time window and capacity for additional players (US08–11).'
    participations = 'A player response to an invitation (US10). Attendance requires separate evidence.'
    public_profiles = 'Public display name and appearance settings (US02).'
    user_library_activities = 'Activities saved by an account. A new library starts empty.'
    location_submissions = 'New venue or correction submitted for review (US05–06).'
    submission_activities = 'Sports proposed in a venue submission.'
    content_reports = 'Private report targeting exactly one venue or game (US13).'
    moderation_decisions = 'Final decision and immutable audit snapshots for a venue submission or report (US14).'
    idempotency_requests = 'Command outcome for safe retries within 24 hours.'
    AspNetUsers = 'Private ASP.NET Core Identity account and authentication state (US01).'
    AspNetRoles = 'Application roles such as Moderator. PostgreSQL uses a separate set of roles.'
    AspNetUserRoles = 'Account membership in an application role.'
    AspNetRoleClaims = 'Identity claims assigned to a role.'
    AspNetUserClaims = 'Identity claims assigned to an account.'
    AspNetUserLogins = 'External login provider links. SteamIRL currently uses local login.'
    AspNetUserTokens = 'Private Identity tokens scoped to an account and provider.'
    __EFMigrationsHistory = 'EF Core record of applied migrations.'
    account_directory = 'Restricted report with fully masked email and public display name.'
    location_catalogue = 'Approved venues and enabled activity links.'
    session_overview = 'Invitations, active responses and status calculated at query time.'
}
$fields = @{
    AvatarUrl = 'HTTPS avatar URL or empty string'
    BackgroundUrl = 'HTTPS profile background URL or empty string'
    ThemeColor = 'Profile colour in #RRGGBB format'
    category = 'Activity category label'
    banner_url = 'Activity banner URL'
    video_url = 'Optional activity video URL'
    photo_urls_json = 'Ordered JSON array of up to four distinct HTTPS photo URLs'
    creator_id = 'Submitting account, NULL for seeded catalogue entries'
    is_removed = 'Whether the activity is hidden from the public catalogue'
    removed_at = 'Time of removal'
    removed_by_id = 'Account that removed the activity'
    removal_reason = 'Reason for removal'
    profile_user_id = 'Owner of the profile receiving the comment'
    author_id = 'Account that wrote the comment'
    body = 'Comment text, 1–500 characters after trimming'
    created_at = 'Comment creation time'
    kicker = 'Short announcement label'
    title = 'Announcement title'
    image_url = 'HTTPS announcement image URL or empty string'
    updated_by_id = 'Moderator who last updated the announcement'
    Id = 'Record identifier'
    UserId = 'Account identifier'
    RoleId = 'Application role'
    LocationId = 'Venue'
    ActivityId = 'Catalogue activity'
    SessionId = 'Game invitation'
    AuthorId = 'Account submitting a proposal or report'
    ModeratorId = 'Account making the decision'
    OrganiserId = 'Account organising the game'
    SubmissionId = 'Proposal under review'
    ReportId = 'Report under review'
    Name = 'Name'
    Description = 'Description'
    Address = 'Venue address or landmark'
    DisplayName = 'Public display name, 2–60 characters after trimming'
    Latitude = 'Venue latitude in degrees, from −90 to 90'
    Longitude = 'Venue longitude in degrees, from −180 to 180'
    ApprovalStatus = 'Pending, Approved, Rejected or Removed'
    Revision = 'Current venue revision, starting at 1'
    IsEnabled = 'Whether the venue supports this activity'
    UpdatedAt = 'Last modification time'
    CreatedAt = 'Creation time'
    SubmittedAt = 'Server time of submission'
    SourceUrl = 'Optional HTTPS source for venue information'
    SourceCheckedAt = 'Recorded time of the source check'
    CoordinateNote = 'Precision of the map point and nearby landmarks'
    AccessNotes = 'Access conditions and available equipment'
    Kind = 'Record type'
    SkillLevel = 'Beginner, Intermediate or Advanced'
    EquipmentStatus = 'BallAvailable, BallNeeded or NotSpecified'
    Capacity = 'Additional players requested, from 1 to 30'
    StartsAt = 'Game start'
    EndsAt = 'Game end, strictly after the start'
    CancelledAt = 'Cancellation time, NULL while uncancelled'
    CancellationReason = 'Public reason for cancellation without private report details'
    JoinedAt = 'Time of the latest join'
    LeftAt = 'Time of withdrawal, NULL for an active response'
    Key = 'Client retry key scoped to the account'
    Operation = 'Command type'
    RequestHash = 'SHA-256 digest of the serialised command payload'
    ResponseJson = 'Original JSON response for a retry'
    ResponseStatus = 'Original HTTP status code'
    ContentType = 'Original response media type'
    ResourceLocation = 'Optional URI of the created resource'
    ExpiresAt = 'End of the 24-hour retry window'
    State = 'Review state'
    BaseRevision = 'Venue revision used to prepare the proposal'
    Fingerprint = 'Digest used to detect duplicate venue proposals'
    OriginalDataJson = 'Prior venue snapshot for a correction, JSON null for a new venue'
    Evidence = 'Private supporting information for the author and moderator'
    Reason = 'Report category or explanation of a moderation decision'
    Details = 'Private report details'
    Action = 'Moderation action'
    BeforeJson = 'Private audit snapshot before the decision'
    AfterJson = 'Private audit snapshot after the decision'
    AffectedSessions = 'Number of active games cancelled by the decision'
    DecidedAt = 'Decision time'
    UserName = 'Internal Identity login name'
    NormalizedUserName = 'Unique lookup value for a supplied login name'
    Email = 'Private address used for sign-in'
    NormalizedEmail = 'Unique lookup value for a supplied email'
    EmailConfirmed = 'Email confirmation flag'
    PasswordHash = 'Encoded password hash managed by Identity'
    SecurityStamp = 'Identity security state marker'
    ConcurrencyStamp = 'Identity optimistic concurrency token'
    PhoneNumber = 'Optional Identity field. The UI currently collects no phone number.'
    PhoneNumberConfirmed = 'Phone confirmation flag'
    TwoFactorEnabled = 'Two-factor authentication flag'
    LockoutEnd = 'End of sign-in lockout'
    LockoutEnabled = 'Whether Identity can lock this account'
    AccessFailedCount = 'Failed sign-in counter'
    NormalizedName = 'Unique lookup value for a supplied role name'
    ClaimType = 'Claim type'
    ClaimValue = 'Claim value'
    LoginProvider = 'Login provider'
    ProviderKey = 'Account identifier at the provider'
    ProviderDisplayName = 'Provider display name'
    Value = 'Private Identity token value'
    MigrationId = 'Applied migration identifier'
    ProductVersion = 'EF Core version that recorded the migration'
    slug = 'Unique activity slug using lowercase Latin letters and single hyphens between words'
    user_id = 'Account identifier'
    display_name = 'Public display name'
    email_masked = 'Fixed mask for a supplied email, NULL for a missing email'
    added_at = 'Time the account added the activity to its library'
    location_id = 'Venue identifier'
    location_name = 'Venue name'
    updated_at = 'Last modification time'
    activity_id = 'Activity identifier'
    activity_slug = 'Activity slug'
    activity_name = 'Activity name'
    session_id = 'Invitation identifier'
    additional_capacity = 'Number of places for additional players'
    active_participants = 'Number of responses with no withdrawal time'
    remaining_places = 'Available additional places, with a minimum of zero'
    starts_at = 'Start time'
    ends_at = 'End time'
    status = 'Status in order of precedence (Cancelled, Expired, Full, Open)'
}
$overrides = @{
    'AspNetRoles.Name' = 'Application role name'
    'AspNetUserTokens.Name' = 'Token name within the account and provider'
    'activity_submissions.Slug' = 'Proposed slug. One pending proposal per author and slug.'
    'activity_submissions.BannerUrl' = 'Required HTTPS banner URL for a proposal'
    'activity_submissions.VideoUrl' = 'Optional HTTPS video URL'
    'activity_submissions.PhotoUrlsJson' = $fields.photo_urls_json
    'activity_submissions.State' = 'Pending, Approved or Rejected'
    'activity_submission_decisions.Action' = 'Approve or Reject'
    'location_submissions.Kind' = 'New or Correction'
    'location_submissions.State' = 'Pending, Approved or Rejected'
    'content_reports.State' = 'Open, Resolved or Dismissed'
    'sessions.Kind' = 'Planned or Immediate'
    'session_overview.kind' = 'Planned or Immediate'
    'moderation_decisions.Action' = 'Approve or Reject for proposals, Resolve, Dismiss or RemoveContent for reports'
}

function Cell($value) { if ($null -eq $value -or "$value" -eq '') { return '—' }; return ("$value".Replace('|','\|').Replace("`n",' ')) }
$baseTables = @($tables | Where-Object kind -eq 'r')
$views = @($tables | Where-Object kind -eq 'v')
$lines = New-Object 'System.Collections.Generic.List[string]'
$lines.Add('# SteamIRL data dictionary')
$lines.Add('')
$lines.Add("The PostgreSQL catalogue contains $($baseTables.Count) tables including EF Core migration history and $($views.Count) reporting views. The export reads metadata only.")
$lines.Add('')
$lines.Add('The NOT NULL column records the database constraint. For views it describes the view column metadata. The API applies additional validation, including email checks, URL rules and text lengths. Timestamps with time zone identify instants. The UI displays local time in Europe/Vilnius.')
$lines.Add('')
$lines.Add('See the [logical schema](logical-schema.md), [normalisation and integrity rules](normalization.md) and [access matrix](database-security.md).')
foreach ($table in $tables) {
    $lines.Add('')
    $lines.Add("## $($table.schema_name).$($table.table_name)")
    $lines.Add('')
    $lines.Add($purpose[$table.table_name])
    $lines.Add('')
    $lines.Add('| Column | PostgreSQL type | NOT NULL | Default / identity | Meaning and quality rules |')
    $lines.Add('| --- | --- | --- | --- | --- |')
    foreach ($column in $table.columns) {
        $description = $overrides["$($table.table_name).$($column.name)"]
        if (!$description) { $description = $fields[$column.name] }
        if (!$description) { throw "Missing dictionary description for $($table.table_name).$($column.name)" }
        $default = Cell $column.default
        if ($column.identity -eq 'd') { $default = 'IDENTITY BY DEFAULT' }
        if ($column.identity -eq 'a') { $default = 'IDENTITY ALWAYS' }
        $lines.Add("| $($column.name) | $($column.type) | $($column.required) | $default | $description |")
    }
    if ($table.constraints) {
        $lines.Add('')
        $lines.Add('**Constraints**')
        $lines.Add('')
        foreach ($constraint in $table.constraints) {
            $lines.Add('- `' + $constraint.name + '` — `' + (Cell $constraint.definition) + '`.')
        }
    }
    if ($table.indexes) {
        $lines.Add('')
        $lines.Add('**Indexes**')
        $lines.Add('')
        foreach ($index in $table.indexes) { $lines.Add('- `' + (Cell $index) + '`.') }
    }
}

$diagram = New-Object 'System.Collections.Generic.List[string]'
$diagram.Add('# SteamIRL logical schema')
$diagram.Add('')
$diagram.Add('Each relationship label lists the foreign key columns on the child side. A solid line means that the foreign key forms part of the child primary key. A dashed line indicates a separate reference. Multiple PK columns form one composite key.')
$diagram.Add('')
$diagram.Add('An account has at most one public profile. The library, venue activities, proposed activities and participations use link tables. A game references a valid venue and activity pair. The two optional targets of a report or moderation decision are mutually exclusive under a CHECK constraint.')
$diagram.Add('')
$diagram.Add('```mermaid')
$diagram.Add('erDiagram')
$entities = $baseTables | Where-Object { $_.table_name -ne '__EFMigrationsHistory' }
foreach ($table in $entities) {
    $primaryKey = @($table.constraints | Where-Object type -eq 'p').columns
    $foreignKeys = @($table.constraints | Where-Object type -eq 'f')
    foreach ($foreignKey in $foreignKeys) {
        $parent = if ($foreignKey.optional) { '|o' } else { '||' }
        $child = if ($foreignKey.unique) { 'o|' } else { 'o{' }
        $outsideKey = @($foreignKey.columns | Where-Object { $_ -notin $primaryKey })
        $line = if ($outsideKey.Count) { '..' } else { '--' }
        $label = $foreignKey.columns -join ', '
        $diagram.Add("    $($foreignKey.target) $parent$line$child $($table.table_name) : `"$label`"")
    }
}
foreach ($table in $entities) {
    $primaryKey = @($table.constraints | Where-Object type -eq 'p').columns
    $foreignKeyColumns = @($table.constraints | Where-Object type -eq 'f').columns
    $diagram.Add("    $($table.table_name) {")
    foreach ($column in $table.columns) {
        $keys = @()
        if ($column.name -in $primaryKey) { $keys += 'PK' }
        if ($column.name -in $foreignKeyColumns) { $keys += 'FK' }
        if (!$keys.Count) { continue }
        $type = if ($column.type -like 'character varying*') { 'string' } else { $column.type }
        $diagram.Add("        $type $($column.name) $($keys -join ', ')")
    }
    $diagram.Add('    }')
}
$diagram.Add('```')
$diagram.Add('')
$diagram.Add('The migration journal `__EFMigrationsHistory` records schema versions. The three reporting views read existing rows. `account_directory` joins private accounts to public profiles and masks email. `location_catalogue` joins venues to enabled sports. `session_overview` adds game and participation data to calculate available places and status.')
$diagram.Add('')
$diagram.Add('The [data dictionary](data-dictionary.md) contains the full columns, keys, constraints and indexes. The [normalisation analysis](normalization.md) explains the functional dependencies.')

$outputPath = [IO.Path]::GetFullPath($OutputDirectory)
$encoding = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllLines((Join-Path $outputPath 'data-dictionary.md'), $lines, $encoding)
[IO.File]::WriteAllLines((Join-Path $outputPath 'logical-schema.md'), $diagram, $encoding)
Write-Host "Exported metadata for $($tables.Count) tables/views. No user records or credentials exported."
