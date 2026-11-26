using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SteamIRL.Api.Features.ActivitySubmissions;

public sealed class ActivitySubmissionConfiguration : IEntityTypeConfiguration<ActivitySubmission>
{
    public void Configure(EntityTypeBuilder<ActivitySubmission> item)
    {
        item.ToTable("activity_submissions", table => table.HasCheckConstraint("ck_activity_submission_state", "\"State\" IN ('Pending','Approved','Rejected')"));
        item.HasKey(value => value.Id);
        item.Property(value => value.Name).HasMaxLength(120).IsRequired();
        item.Property(value => value.Slug).HasMaxLength(80).IsRequired();
        item.Property(value => value.Category).HasMaxLength(80).IsRequired();
        item.Property(value => value.Description).HasMaxLength(2000).IsRequired();
        item.Property(value => value.BannerUrl).HasMaxLength(1000).IsRequired();
        item.Property(value => value.VideoUrl).HasMaxLength(1000).IsRequired();
        item.Property(value => value.PhotoUrlsJson).HasColumnType("jsonb");
        item.Property(value => value.State).HasConversion<string>().HasMaxLength(16);
        item.HasOne(value => value.Author).WithMany().HasForeignKey(value => value.AuthorId).OnDelete(DeleteBehavior.Restrict);
        item.HasIndex(value => new { value.State, value.SubmittedAt });
        item.HasIndex(value => new { value.AuthorId, value.SubmittedAt });
        item.HasIndex(value => new { value.AuthorId, value.Slug }).IsUnique().HasFilter("\"State\" = 'Pending'");
    }
}

public sealed class ActivitySubmissionDecisionConfiguration : IEntityTypeConfiguration<ActivitySubmissionDecision>
{
    public void Configure(EntityTypeBuilder<ActivitySubmissionDecision> item)
    {
        item.ToTable("activity_submission_decisions", table =>
        {
            table.HasCheckConstraint("ck_activity_submission_decision_action", "\"Action\" IN ('Approve','Reject')");
            table.HasCheckConstraint("ck_activity_submission_decision_reason", "length(trim(\"Reason\")) >= 10");
        });
        item.HasKey(value => value.Id);
        item.Property(value => value.Action).HasConversion<string>().HasMaxLength(20);
        item.Property(value => value.Reason).HasMaxLength(1000).IsRequired();
        item.HasOne(value => value.Submission).WithOne(value => value.Decision).HasForeignKey<ActivitySubmissionDecision>(value => value.SubmissionId).OnDelete(DeleteBehavior.Restrict);
        item.HasOne(value => value.Moderator).WithMany().HasForeignKey(value => value.ModeratorId).OnDelete(DeleteBehavior.Restrict);
        item.HasIndex(value => value.SubmissionId).IsUnique();
    }
}
