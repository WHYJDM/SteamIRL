using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SteamIRL.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ActivitySubmissions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "banner_url",
                table: "activities",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "category",
                table: "activities",
                type: "character varying(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<Guid>(
                name: "creator_id",
                table: "activities",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "photo_urls_json",
                table: "activities",
                type: "jsonb",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<string>(
                name: "video_url",
                table: "activities",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "activity_submissions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Category = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    BannerUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    VideoUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    PhotoUrlsJson = table.Column<string>(type: "jsonb", nullable: false),
                    State = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    SubmittedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_activity_submissions", x => x.Id);
                    table.CheckConstraint("ck_activity_submission_state", "\"State\" IN ('Pending','Approved','Rejected')");
                    table.ForeignKey(
                        name: "FK_activity_submissions_AspNetUsers_AuthorId",
                        column: x => x.AuthorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "activity_submission_decisions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    SubmissionId = table.Column<Guid>(type: "uuid", nullable: false),
                    ModeratorId = table.Column<Guid>(type: "uuid", nullable: false),
                    Action = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Reason = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    DecidedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_activity_submission_decisions", x => x.Id);
                    table.CheckConstraint("ck_activity_submission_decision_action", "\"Action\" IN ('Approve','Reject')");
                    table.CheckConstraint("ck_activity_submission_decision_reason", "length(trim(\"Reason\")) >= 10");
                    table.ForeignKey(
                        name: "FK_activity_submission_decisions_AspNetUsers_ModeratorId",
                        column: x => x.ModeratorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_activity_submission_decisions_activity_submissions_Submissi~",
                        column: x => x.SubmissionId,
                        principalTable: "activity_submissions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("11111111-1111-4111-8111-111111111111"),
                columns: new[] { "banner_url", "category", "creator_id", "photo_urls_json", "video_url" },
                values: new object[] { "", "", null, "[]", "" });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("22222222-2222-4222-8222-222222222222"),
                columns: new[] { "banner_url", "category", "creator_id", "photo_urls_json", "video_url" },
                values: new object[] { "", "", null, "[]", "" });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("33333333-3333-4333-8333-333333333333"),
                columns: new[] { "banner_url", "category", "creator_id", "photo_urls_json", "video_url" },
                values: new object[] { "", "", null, "[]", "" });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("44444444-4444-4444-8444-444444444444"),
                columns: new[] { "banner_url", "category", "creator_id", "photo_urls_json", "video_url" },
                values: new object[] { "", "", null, "[]", "" });

            migrationBuilder.CreateIndex(
                name: "IX_activities_creator_id",
                table: "activities",
                column: "creator_id");

            migrationBuilder.CreateIndex(
                name: "IX_activity_submission_decisions_ModeratorId",
                table: "activity_submission_decisions",
                column: "ModeratorId");

            migrationBuilder.CreateIndex(
                name: "IX_activity_submission_decisions_SubmissionId",
                table: "activity_submission_decisions",
                column: "SubmissionId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_activity_submissions_AuthorId_Slug",
                table: "activity_submissions",
                columns: new[] { "AuthorId", "Slug" },
                unique: true,
                filter: "\"State\" = 'Pending'");

            migrationBuilder.CreateIndex(
                name: "IX_activity_submissions_AuthorId_SubmittedAt",
                table: "activity_submissions",
                columns: new[] { "AuthorId", "SubmittedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_activity_submissions_State_SubmittedAt",
                table: "activity_submissions",
                columns: new[] { "State", "SubmittedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_activities_AspNetUsers_creator_id",
                table: "activities",
                column: "creator_id",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_activities_AspNetUsers_creator_id",
                table: "activities");

            migrationBuilder.DropTable(
                name: "activity_submission_decisions");

            migrationBuilder.DropTable(
                name: "activity_submissions");

            migrationBuilder.DropIndex(
                name: "IX_activities_creator_id",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "banner_url",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "category",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "creator_id",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "photo_urls_json",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "video_url",
                table: "activities");
        }
    }
}
