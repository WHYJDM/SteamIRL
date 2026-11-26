using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SteamIRL.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ProtectActivitySubmissionDecisions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE TRIGGER activity_submission_decisions_immutable
                    BEFORE UPDATE OR DELETE ON public.activity_submission_decisions
                    FOR EACH ROW EXECUTE FUNCTION public.protect_moderation_decision();
                CREATE TRIGGER activity_submission_decisions_no_truncate
                    BEFORE TRUNCATE ON public.activity_submission_decisions
                    FOR EACH STATEMENT EXECUTE FUNCTION public.protect_moderation_decision();
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP TRIGGER activity_submission_decisions_no_truncate ON public.activity_submission_decisions;
                DROP TRIGGER activity_submission_decisions_immutable ON public.activity_submission_decisions;
                """);
        }
    }
}
