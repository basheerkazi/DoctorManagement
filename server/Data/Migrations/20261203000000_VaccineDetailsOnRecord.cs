using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ClinicDesk.Api.Data.Migrations
{
    /// <summary>
    /// Vaccine details are now typed in with each vaccination, so the separate vaccine list (Vaccines table) is removed.
    /// Each vaccination already holds its own copy of the vaccine details; the manufacturer is copied over before the list goes.
    /// </summary>
    public partial class VaccineDetailsOnRecord : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Manufacturer",
                table: "PatientVaccinations",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql(
                "UPDATE \"PatientVaccinations\" AS pv SET \"Manufacturer\" = v.\"Manufacturer\" " +
                "FROM \"Vaccines\" AS v WHERE pv.\"VaccineId\" = v.\"Id\";");

            migrationBuilder.DropForeignKey(
                name: "FK_PatientVaccinations_Vaccines_VaccineId",
                table: "PatientVaccinations");

            migrationBuilder.DropIndex(
                name: "IX_PatientVaccinations_VaccineId",
                table: "PatientVaccinations");

            migrationBuilder.DropColumn(
                name: "VaccineId",
                table: "PatientVaccinations");

            migrationBuilder.DropTable(
                name: "Vaccines");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Recreates the empty vaccine list; the entries removed by Up are not restored.
            migrationBuilder.CreateTable(
                name: "Vaccines",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Brand = table.Column<string>(type: "text", nullable: false),
                    Manufacturer = table.Column<string>(type: "text", nullable: false),
                    BatchNo = table.Column<string>(type: "text", nullable: false),
                    ManufactureDate = table.Column<DateOnly>(type: "date", nullable: true),
                    ExpiryDate = table.Column<DateOnly>(type: "date", nullable: true),
                    Supplier = table.Column<string>(type: "text", nullable: false),
                    ReceivedDate = table.Column<DateOnly>(type: "date", nullable: true),
                    Notes = table.Column<string>(type: "text", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vaccines", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Vaccines_Name",
                table: "Vaccines",
                column: "Name");

            migrationBuilder.AddColumn<int>(
                name: "VaccineId",
                table: "PatientVaccinations",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_PatientVaccinations_VaccineId",
                table: "PatientVaccinations",
                column: "VaccineId");

            migrationBuilder.AddForeignKey(
                name: "FK_PatientVaccinations_Vaccines_VaccineId",
                table: "PatientVaccinations",
                column: "VaccineId",
                principalTable: "Vaccines",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.DropColumn(
                name: "Manufacturer",
                table: "PatientVaccinations");
        }
    }
}
