using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SteamIRL.Api.Features.Accounts;
using SteamIRL.Api.Features.Activities;

namespace SteamIRL.Api.Features.Library;

public sealed class UserLibraryActivity
{
    public Guid UserId { get; set; }
    public Guid ActivityId { get; set; }
    public DateTimeOffset AddedAt { get; set; }
    public ApplicationUser User { get; set; } = null!;
    public Activity Activity { get; set; } = null!;
}

public sealed class UserLibraryActivityConfiguration : IEntityTypeConfiguration<UserLibraryActivity>
{
    public void Configure(EntityTypeBuilder<UserLibraryActivity> entry)
    {
        entry.ToTable("user_library_activities");
        entry.HasKey(item => new { item.UserId, item.ActivityId });
        entry.Property(item => item.UserId).HasColumnName("user_id");
        entry.Property(item => item.ActivityId).HasColumnName("activity_id");
        entry.Property(item => item.AddedAt).HasColumnName("added_at").IsRequired();
        entry.HasIndex(item => item.ActivityId).HasDatabaseName("ix_user_library_activities_activity_id");
        entry.HasOne(item => item.User).WithMany(user => user.Library).HasForeignKey(item => item.UserId).OnDelete(DeleteBehavior.Cascade);
        entry.HasOne(item => item.Activity).WithMany().HasForeignKey(item => item.ActivityId).OnDelete(DeleteBehavior.Restrict);
    }
}
