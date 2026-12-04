using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClinicDesk.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class RemoveVaccineStock : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Quantity",
                table: "Vaccines");

            migrationBuilder.DropColumn(
                name: "PricePerDose",
                table: "Vaccines");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Quantity",
                table: "Vaccines",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<decimal>(
                name: "PricePerDose",
                table: "Vaccines",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                defaultValue: 0m);
        }
    }
}
