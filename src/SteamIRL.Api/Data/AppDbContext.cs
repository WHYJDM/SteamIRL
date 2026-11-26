using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using SteamIRL.Api.Features.Accounts;
using SteamIRL.Api.Features.Activities;
using SteamIRL.Api.Features.Locations;
using SteamIRL.Api.Features.Sessions;
using SteamIRL.Api.Features.Moderation;
using SteamIRL.Api.Features.Library;
using SteamIRL.Api.Features.ActivitySubmissions;
using SteamIRL.Api.Features.Storefront;

namespace SteamIRL.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Activity> Activities => Set<Activity>();
    public DbSet<PublicProfile> PublicProfiles => Set<PublicProfile>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<LocationActivity> LocationActivities => Set<LocationActivity>();
    public DbSet<GameSession> Sessions => Set<GameSession>();
    public DbSet<Participation> Participations => Set<Participation>();
    public DbSet<IdempotencyRequest> IdempotencyRequests => Set<IdempotencyRequest>();
    public DbSet<LocationSubmission> LocationSubmissions => Set<LocationSubmission>();
    public DbSet<SubmissionActivity> SubmissionActivities => Set<SubmissionActivity>();
    public DbSet<ContentReport> ContentReports => Set<ContentReport>();
    public DbSet<ModerationDecision> ModerationDecisions => Set<ModerationDecision>();
    public DbSet<UserLibraryActivity> UserLibraryActivities => Set<UserLibraryActivity>();
    public DbSet<ActivitySubmission> ActivitySubmissions => Set<ActivitySubmission>();
    public DbSet<ActivitySubmissionDecision> ActivitySubmissionDecisions => Set<ActivitySubmissionDecision>();
    public DbSet<ProfileComment> ProfileComments => Set<ProfileComment>();
    public DbSet<StoreEvent> StoreEvents => Set<StoreEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfiguration(new LocationConfiguration());
        modelBuilder.ApplyConfiguration(new LocationActivityConfiguration());
        modelBuilder.ApplyConfiguration(new SessionConfiguration());
        modelBuilder.ApplyConfiguration(new ParticipationConfiguration());
        modelBuilder.ApplyConfiguration(new IdempotencyConfiguration());
        modelBuilder.ApplyConfiguration(new SubmissionConfiguration());
        modelBuilder.ApplyConfiguration(new SubmissionActivityConfiguration());
        modelBuilder.ApplyConfiguration(new ReportConfiguration());
        modelBuilder.ApplyConfiguration(new DecisionConfiguration());
        modelBuilder.ApplyConfiguration(new UserLibraryActivityConfiguration());
        modelBuilder.ApplyConfiguration(new ActivitySubmissionConfiguration());
        modelBuilder.ApplyConfiguration(new ActivitySubmissionDecisionConfiguration());
        var storeEvent = modelBuilder.Entity<StoreEvent>();
        storeEvent.ToTable("store_events");
        storeEvent.HasKey(item => item.Id);
        storeEvent.Property(item => item.Id).HasColumnName("id").ValueGeneratedNever();
        storeEvent.Property(item => item.Kicker).HasColumnName("kicker").HasMaxLength(60).IsRequired();
        storeEvent.Property(item => item.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        storeEvent.Property(item => item.Description).HasColumnName("description").HasMaxLength(500).IsRequired();
        storeEvent.Property(item => item.ImageUrl).HasColumnName("image_url").HasMaxLength(1000).IsRequired();
        storeEvent.Property(item => item.UpdatedAt).HasColumnName("updated_at");
        storeEvent.Property(item => item.UpdatedById).HasColumnName("updated_by_id");
        storeEvent.HasOne(item => item.UpdatedBy).WithMany().HasForeignKey(item => item.UpdatedById).OnDelete(DeleteBehavior.Restrict);
        storeEvent.HasData(new StoreEvent { Id = 1, Kicker = "Ближайшее событие", Title = "Тут будет ближайшее большое событие — например, Олимпийские игры",
            Description = "Позже здесь появятся даты, тематические активности и быстрый переход к играм события.", ImageUrl = "",
            UpdatedAt = new DateTimeOffset(2026, 11, 26, 0, 0, 0, TimeSpan.Zero) });
        modelBuilder.Entity<IdentityRole<Guid>>().HasData(new IdentityRole<Guid> { Id = ModeratorAccess.RoleId, Name = "Moderator", NormalizedName = "MODERATOR", ConcurrencyStamp = "moderator-role-v1" });
        modelBuilder.Entity<ApplicationUser>().HasIndex(user => user.NormalizedEmail).IsUnique();
        modelBuilder.Entity<ApplicationUser>().HasOne(user => user.Profile).WithOne()
            .HasForeignKey<PublicProfile>(profile => profile.UserId).OnDelete(DeleteBehavior.Cascade);
        var profile = modelBuilder.Entity<PublicProfile>();
        profile.ToTable("public_profiles");
        profile.HasKey(item => item.UserId);
        profile.Property(item => item.DisplayName).HasMaxLength(60).IsRequired();
        profile.Property(item => item.AvatarUrl).HasMaxLength(1000).IsRequired();
        profile.Property(item => item.BackgroundUrl).HasMaxLength(1000).IsRequired();
        profile.Property(item => item.ThemeColor).HasMaxLength(7).IsRequired();
        var profileComment = modelBuilder.Entity<ProfileComment>();
        profileComment.ToTable("profile_comments");
        profileComment.HasKey(item => item.Id);
        profileComment.Property(item => item.Id).HasColumnName("id").ValueGeneratedNever();
        profileComment.Property(item => item.ProfileUserId).HasColumnName("profile_user_id");
        profileComment.Property(item => item.AuthorId).HasColumnName("author_id");
        profileComment.Property(item => item.Body).HasColumnName("body").HasMaxLength(500).IsRequired();
        profileComment.Property(item => item.CreatedAt).HasColumnName("created_at");
        profileComment.HasOne(item => item.Profile).WithMany().HasForeignKey(item => item.ProfileUserId).OnDelete(DeleteBehavior.Cascade);
        profileComment.HasOne(item => item.Author).WithMany().HasForeignKey(item => item.AuthorId).OnDelete(DeleteBehavior.Cascade);
        profileComment.HasIndex(item => new { item.ProfileUserId, item.CreatedAt, item.Id });
        var activity = modelBuilder.Entity<Activity>();
        activity.ToTable("activities", table => table.HasCheckConstraint(
            "ck_activities_slug", "slug ~ '^[a-z]+(-[a-z]+)*$'"));
        activity.HasKey(item => item.Id);
        activity.Property(item => item.Id).HasColumnName("id").ValueGeneratedNever();
        activity.Property(item => item.Slug).HasColumnName("slug").HasMaxLength(80).IsRequired();
        activity.Property(item => item.Name).HasColumnName("name").HasMaxLength(120).IsRequired();
        activity.Property(item => item.Description).HasColumnName("description").HasMaxLength(2000).IsRequired();
        activity.Property(item => item.Category).HasColumnName("category").HasMaxLength(80).IsRequired();
        activity.Property(item => item.BannerUrl).HasColumnName("banner_url").HasMaxLength(1000).IsRequired();
        activity.Property(item => item.VideoUrl).HasColumnName("video_url").HasMaxLength(1000).IsRequired();
        activity.Property(item => item.PhotoUrlsJson).HasColumnName("photo_urls_json").HasColumnType("jsonb").IsRequired();
        activity.Property(item => item.CreatorId).HasColumnName("creator_id");
        activity.HasOne(item => item.Creator).WithMany().HasForeignKey(item => item.CreatorId).OnDelete(DeleteBehavior.Restrict);
        activity.Property(item => item.IsRemoved).HasColumnName("is_removed");
        activity.Property(item => item.RemovedAt).HasColumnName("removed_at");
        activity.Property(item => item.RemovedById).HasColumnName("removed_by_id");
        activity.Property(item => item.RemovalReason).HasColumnName("removal_reason").HasMaxLength(1000).IsRequired();
        activity.HasOne(item => item.RemovedBy).WithMany().HasForeignKey(item => item.RemovedById).OnDelete(DeleteBehavior.Restrict);
        activity.HasIndex(item => item.Slug).IsUnique();
        activity.HasData(
            new Activity { Id = Guid.Parse("11111111-1111-4111-8111-111111111111"), Slug = "volleyball", Name = "Волейбол", Description = "Найди площадку и компанию для игры в волейбол." },
            new Activity { Id = Guid.Parse("22222222-2222-4222-8222-222222222222"), Slug = "basketball", Name = "Баскетбол", Description = "Собери команду для игры на открытой площадке." },
            new Activity { Id = Guid.Parse("33333333-3333-4333-8333-333333333333"), Slug = "football", Name = "Футбол", Description = "Планируй игру и находи недостающих игроков." },
            new Activity { Id = Guid.Parse("44444444-4444-4444-8444-444444444444"), Slug = "table-tennis", Name = "Настольный теннис", Description = "Найди место для партии и партнёра по игре." });
    }
}
