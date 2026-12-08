using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class PatientEndpoints
{
    public static void MapPatients(this RouteGroupBuilder g)
    {
        g.MapGet("/patients", async (string? q, int? take, AppDb db) =>
        {
            var query = db.Patients.AsQueryable();
            if (!string.IsNullOrWhiteSpace(q))
            {
                var t = q.Trim().ToLower();
                query = query.Where(p => p.FullName.ToLower().Contains(t) || p.Phone.Contains(t) || p.PatientCode.ToLower().Contains(t));
            }
            return await query.OrderByDescending(p => p.Id).Take(take ?? 100).ToListAsync();
        });

        g.MapGet("/patients/{id:int}", async (int id, AppDb db) =>
            await db.Patients.FindAsync(id) is { } p ? Results.Ok(p) : Results.NotFound());

        // Full history: visits (with prescriptions), bills, appointments
        g.MapGet("/patients/{id:int}/history", async (int id, AppDb db) =>
        {
            var p = await db.Patients.FindAsync(id);
            if (p is null) return Results.NotFound();
            var visits = await db.Visits.Include(v => v.Items).Where(v => v.PatientId == id)
                .OrderByDescending(v => v.VisitDate).ToListAsync();
            var bills = await db.Bills.Where(b => b.PatientId == id).OrderByDescending(b => b.BillDate).ToListAsync();
            var appts = await db.Appointments.Where(a => a.PatientId == id).OrderByDescending(a => a.Date).Take(20).ToListAsync();
            var family = p.FamilyId is null ? new List<Patient>() : await db.Patients
                .Where(x => x.FamilyId == p.FamilyId).OrderByDescending(x => x.IsFamilyHead).ThenBy(x => x.Id).ToListAsync();
            var vaccinationCount = await db.PatientVaccinations.CountAsync(x => x.PatientId == id);
            return Results.Ok(new { patient = p, visits, bills, appointments = appts, family, vaccinationCount });
        });

        g.MapPost("/patients", async (Patient p, AppDb db) =>
        {
            if (string.IsNullOrWhiteSpace(p.FullName)) return Results.BadRequest(new { error = "Name is required" });
            p.Id = 0; p.FamilyId = null; p.Family = null; p.IsFamilyHead = false; p.RelationToHead = "";
            p.CreatedAt = DateTime.UtcNow;
            p.PatientCode = "TEMP-" + Guid.NewGuid().ToString("N");
            db.Patients.Add(p);
            await db.SaveChangesAsync();
            p.PatientCode = $"P{p.Id:D5}";
            await db.SaveChangesAsync();
            return Results.Created($"/api/patients/{p.Id}", p);
        });

        g.MapPut("/patients/{id:int}", async (int id, Patient input, AppDb db) =>
        {
            var p = await db.Patients.FindAsync(id);
            if (p is null) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(input.FullName)) return Results.BadRequest(new { error = "Name is required" });
            input.Id = id; input.PatientCode = p.PatientCode; input.CreatedAt = p.CreatedAt;
            input.FamilyId = p.FamilyId; input.IsFamilyHead = p.IsFamilyHead; input.RelationToHead = p.RelationToHead;
            db.Entry(p).CurrentValues.SetValues(input);
            await db.SaveChangesAsync();
            return Results.Ok(p);
        });

        g.MapFamily();

        g.MapDelete("/patients/{id:int}", async (int id, AppDb db) =>
        {
            if (await db.Visits.AnyAsync(v => v.PatientId == id) || await db.Bills.AnyAsync(b => b.PatientId == id)
                || await db.PatientVaccinations.AnyAsync(v => v.PatientId == id))
                return Results.BadRequest(new { error = "Patient has visits, bills or vaccinations and cannot be deleted" });
            await db.Appointments.Where(a => a.PatientId == id).ExecuteDeleteAsync();
            await db.Patients.Where(p => p.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
