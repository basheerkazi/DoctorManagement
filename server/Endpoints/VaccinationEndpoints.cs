using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public record VaccinationInput(string? VaccineName, string? Brand, string? Manufacturer, string? BatchNo,
    DateOnly? ManufactureDate, DateOnly? ExpiryDate, string? DoseLabel, DateOnly? DateGiven, string? Site,
    DateOnly? NextDueDate, string? Notes);

// Vaccines given to patients. The vaccine details are typed in with each record.
public static class VaccinationEndpoints
{
    public static void MapVaccinations(this RouteGroupBuilder g)
    {
        g.MapGet("/patients/{id:int}/vaccinations", async (int id, AppDb db) =>
            await db.PatientVaccinations.Where(x => x.PatientId == id)
                .OrderByDescending(x => x.DateGiven).ThenByDescending(x => x.Id).ToListAsync());

        // Vaccines entered before, latest batch of each first, so the form can fill in the details again.
        g.MapGet("/vaccinations/recent", async (AppDb db) =>
        {
            var rows = await db.PatientVaccinations.OrderByDescending(x => x.Id).Take(500)
                .Select(x => new { x.VaccineName, x.Brand, x.Manufacturer, x.BatchNo, x.ManufactureDate, x.ExpiryDate })
                .ToListAsync();
            return rows.DistinctBy(x => (x.VaccineName.ToLower(), x.Brand.ToLower(), x.BatchNo.ToLower())).Take(100);
        });

        g.MapPost("/patients/{id:int}/vaccinations", async (int id, VaccinationInput input, AppDb db) =>
        {
            if (!await db.Patients.AnyAsync(p => p.Id == id)) return Results.NotFound();
            var name = (input.VaccineName ?? "").Trim();
            var batch = (input.BatchNo ?? "").Trim();
            string? error =
                name == "" ? "Name of vaccine is required"
                : batch == "" ? "Batch no is required"
                : input.ManufactureDate is null ? "Date of manufacture is required"
                : input.ExpiryDate is null ? "Expiry date is required"
                : input.DateGiven is null ? "Date given is required"
                : input.ExpiryDate <= input.ManufactureDate ? "Expiry date must be after the date of manufacture"
                : input.DateGiven > Dates.Today ? "Date given cannot be in the future"
                : input.ManufactureDate > input.DateGiven ? "Date of manufacture cannot be after the date given"
                : input.ExpiryDate < input.DateGiven ? "This vaccine had expired on the date given"
                : input.NextDueDate <= input.DateGiven ? "Next due date must be after the date given"
                : null;
            if (error is not null) return Results.BadRequest(new { error });
            var v = new PatientVaccination
            {
                PatientId = id, VaccineName = name, Brand = (input.Brand ?? "").Trim(), Manufacturer = (input.Manufacturer ?? "").Trim(),
                BatchNo = batch, ManufactureDate = input.ManufactureDate, ExpiryDate = input.ExpiryDate,
                DoseLabel = (input.DoseLabel ?? "").Trim(), DateGiven = input.DateGiven!.Value, Site = (input.Site ?? "").Trim(),
                NextDueDate = input.NextDueDate, Notes = (input.Notes ?? "").Trim(),
            };
            db.PatientVaccinations.Add(v);
            await db.SaveChangesAsync();
            return Results.Created($"/api/vaccinations/{v.Id}", v);
        });

        g.MapGet("/vaccinations/{id:int}", async (int id, AppDb db) =>
            await db.PatientVaccinations.Include(x => x.Patient).FirstOrDefaultAsync(x => x.Id == id)
                is { } v ? Results.Ok(v) : Results.NotFound());

        g.MapDelete("/vaccinations/{id:int}", async (int id, AppDb db) =>
        {
            await db.PatientVaccinations.Where(x => x.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
