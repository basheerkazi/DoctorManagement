using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class VisitEndpoints
{
    // Adds any prescribed medicine that is not yet in the medicine list, using this prescription's dosage as default.
    static async Task AddNewMedicines(AppDb db, IEnumerable<PrescriptionItem> items)
    {
        var known = (await db.Medicines.Select(m => m.Name.ToLower()).ToListAsync()).ToHashSet();
        foreach (var i in items)
        {
            var name = i.MedicineName.Trim();
            if (name.Length == 0 || !known.Add(name.ToLower())) continue;
            db.Medicines.Add(new Medicine { Name = name, DefaultDosage = i.Dosage, DefaultTiming = i.Timing, DefaultDays = i.Days });
        }
    }

    public static void MapVisits(this RouteGroupBuilder g)
    {
        g.MapGet("/visits", async (DateOnly? from, DateOnly? to, AppDb db) =>
        {
            var (f, t) = Dates.LocalRangeToUtc(from ?? Dates.Today, to ?? Dates.Today);
            return await db.Visits.Include(v => v.Patient).Where(v => v.VisitDate >= f && v.VisitDate < t)
                .OrderByDescending(v => v.VisitDate).ToListAsync();
        });

        g.MapGet("/visits/{id:int}", async (int id, AppDb db) =>
            await db.Visits.Include(v => v.Items).Include(v => v.Patient).FirstOrDefaultAsync(v => v.Id == id)
                is { } v ? Results.Ok(v) : Results.NotFound());

        g.MapPost("/visits", async (Visit v, int? appointmentId, AppDb db) =>
        {
            if (!await db.Patients.AnyAsync(p => p.Id == v.PatientId))
                return Results.BadRequest(new { error = "Patient not found" });
            v.Id = 0; v.Patient = null;
            v.VisitDate = v.VisitDate == default ? DateTime.UtcNow : Dates.ToUtc(v.VisitDate);
            v.Items = v.Items.Where(i => !string.IsNullOrWhiteSpace(i.MedicineName)).ToList();
            foreach (var i in v.Items) { i.Id = 0; i.VisitId = 0; }
            db.Visits.Add(v);
            if (appointmentId is int aid && await db.Appointments.FindAsync(aid) is { } appt)
                appt.Status = "Completed";
            await AddNewMedicines(db, v.Items);
            await db.SaveChangesAsync();
            return Results.Created($"/api/visits/{v.Id}", v);
        });

        g.MapPut("/visits/{id:int}", async (int id, Visit input, AppDb db) =>
        {
            var v = await db.Visits.Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id);
            if (v is null) return Results.NotFound();
            input.Id = id; input.PatientId = v.PatientId;
            input.VisitDate = input.VisitDate == default ? v.VisitDate : Dates.ToUtc(input.VisitDate);
            db.Entry(v).CurrentValues.SetValues(input);
            db.PrescriptionItems.RemoveRange(v.Items);
            v.Items = input.Items.Where(i => !string.IsNullOrWhiteSpace(i.MedicineName))
                .Select(i => { i.Id = 0; i.VisitId = id; return i; }).ToList();
            await AddNewMedicines(db, v.Items);
            await db.SaveChangesAsync();
            return Results.Ok(v);
        });

        g.MapDelete("/visits/{id:int}", async (int id, AppDb db) =>
        {
            await db.Bills.Where(b => b.VisitId == id).ExecuteUpdateAsync(s => s.SetProperty(b => b.VisitId, (int?)null));
            await db.Visits.Where(v => v.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
