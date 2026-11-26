using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SteamIRL.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SoftRemoveActivities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_removed",
                table: "activities",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "removal_reason",
                table: "activities",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "removed_at",
                table: "activities",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "removed_by_id",
                table: "activities",
                type: "uuid",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("11111111-1111-4111-8111-111111111111"),
                columns: new[] { "is_removed", "removal_reason", "removed_at", "removed_by_id" },
                values: new object[] { false, "", null, null });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("22222222-2222-4222-8222-222222222222"),
                columns: new[] { "is_removed", "removal_reason", "removed_at", "removed_by_id" },
                values: new object[] { false, "", null, null });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("33333333-3333-4333-8333-333333333333"),
                columns: new[] { "is_removed", "removal_reason", "removed_at", "removed_by_id" },
                values: new object[] { false, "", null, null });

            migrationBuilder.UpdateData(
                table: "activities",
                keyColumn: "id",
                keyValue: new Guid("44444444-4444-4444-8444-444444444444"),
                columns: new[] { "is_removed", "removal_reason", "removed_at", "removed_by_id" },
                values: new object[] { false, "", null, null });

            migrationBuilder.CreateIndex(
                name: "IX_activities_removed_by_id",
                table: "activities",
                column: "removed_by_id");

            migrationBuilder.AddForeignKey(
                name: "FK_activities_AspNetUsers_removed_by_id",
                table: "activities",
                column: "removed_by_id",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_activities_AspNetUsers_removed_by_id",
                table: "activities");

            migrationBuilder.DropIndex(
                name: "IX_activities_removed_by_id",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "is_removed",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "removal_reason",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "removed_at",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "removed_by_id",
                table: "activities");
        }
    }
}
