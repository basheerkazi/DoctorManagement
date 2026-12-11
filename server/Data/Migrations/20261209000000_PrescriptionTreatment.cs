using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClinicDesk.Api.Data.Migrations
{
    /// <summary>
    /// Each prescribed medicine now has one free-text Treatment instead of dosage, timing, days and instructions.
    /// The old columns stay so earlier prescriptions keep their details.
    /// </summary>
    [DbContext(typeof(AppDb))]
    [Migration("20261209000000_PrescriptionTreatment")]
    public partial class PrescriptionTreatment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Treatment",
                table: "PrescriptionItems",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Treatment",
                table: "PrescriptionItems");
        }
    }
}
