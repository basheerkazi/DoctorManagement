using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

// One vaccine in a visit. A visit can give several vaccines at once; they share the date given and notes.
public record VaccinationItem(string? VaccineName, string? Brand, string? Manufacturer, string? BatchNo,
    DateOnly? ExpiryDate, string? DoseLabel);
public record VaccinationInput(DateOnly? DateGiven, string? Notes, List<VaccinationItem>? Items);

// Vaccines given to patients. The vaccine details are typed in with each record.
public static class VaccinationEndpoints
{
    const int MaxPerVisit = 20;

    public static void MapVaccinations(this RouteGroupBuilder g)
    {
        g.MapGet("/patients/{id:int}/vaccinations", async (int id, AppDb db) =>
            await db.PatientVaccinations.Where(x => x.PatientId == id)
                .OrderByDescending(x => x.DateGiven).ThenByDescending(x => x.Id).ToListAsync());

        // Vaccines entered before, latest batch of each first, so the form can fill in the details again.
        g.MapGet("/vaccinations/recent", async (AppDb db) =>
        {
            var rows = await db.PatientVaccinations.OrderByDescending(x => x.Id).Take(500)
                .Select(x => new { x.VaccineName, x.Brand, x.Manufacturer, x.BatchNo, x.ExpiryDate })
                .ToListAsync();
            return rows.DistinctBy(x => (x.VaccineName.ToLower(), x.Brand.ToLower(), x.BatchNo.ToLower())).Take(100);
        });

        // Records every vaccine of the visit together: if one is not valid, none is saved.
        g.MapPost("/patients/{id:int}/vaccinations", async (int id, VaccinationInput input, AppDb db) =>
        {
            if (!await db.Patients.AnyAsync(p => p.Id == id)) return Results.NotFound();
            var items = input.Items ?? [];
            string? error =
                input.DateGiven is null ? "Date given is required"
                : input.DateGiven > Dates.Today ? "Date given cannot be in the future"
                : items.Count == 0 ? "Add at least one vaccine"
                : items.Count > MaxPerVisit ? $"At most {MaxPerVisit} vaccines can be added at a time"
                : null;
            for (var i = 0; error is null && i < items.Count; i++)
            {
                var x = items[i];
                var problem =
                    (x.VaccineName ?? "").Trim() == "" ? "Name of vaccine is required"
                    : (x.BatchNo ?? "").Trim() == "" ? "Batch no is required"
                    : x.ExpiryDate is null ? "Expiry date is required"
                    : x.ExpiryDate < input.DateGiven ? "This vaccine had expired on the date given"
                    : null;
                if (problem is not null) error = items.Count > 1 ? $"Vaccine {i + 1}: {problem}" : problem;
            }
            if (error is not null) return Results.BadRequest(new { error });

            var saved = items.Select(x => new PatientVaccination
            {
                PatientId = id, VaccineName = x.VaccineName!.Trim(), Brand = (x.Brand ?? "").Trim(), Manufacturer = (x.Manufacturer ?? "").Trim(),
                BatchNo = x.BatchNo!.Trim(), ExpiryDate = x.ExpiryDate, DoseLabel = (x.DoseLabel ?? "").Trim(),
                DateGiven = input.DateGiven!.Value, Notes = (input.Notes ?? "").Trim(),
            }).ToList();
            db.PatientVaccinations.AddRange(saved);
            await db.SaveChangesAsync();
            return Results.Created($"/api/vaccinations/{saved[0].Id}", saved);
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
