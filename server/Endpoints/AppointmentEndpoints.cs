using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public record AppointmentInput(int PatientId, DateOnly Date, TimeOnly? Time, string? Reason, string? Status);

public static class AppointmentEndpoints
{
    public static void MapAppointments(this RouteGroupBuilder g)
    {
        g.MapGet("/appointments", async (DateOnly? date, AppDb db) =>
        {
            var d = date ?? Dates.Today;
            return await db.Appointments.Include(a => a.Patient).Where(a => a.Date == d)
                .OrderBy(a => a.TokenNo).ToListAsync();
        });

        g.MapPost("/appointments", async (AppointmentInput input, AppDb db) =>
        {
            if (!await db.Patients.AnyAsync(p => p.Id == input.PatientId))
                return Results.BadRequest(new { error = "Patient not found" });
            var next = (await db.Appointments.Where(a => a.Date == input.Date).MaxAsync(a => (int?)a.TokenNo) ?? 0) + 1;
            var a = new Appointment
            {
                PatientId = input.PatientId, Date = input.Date, Time = input.Time,
                Reason = input.Reason ?? "", Status = "Scheduled", TokenNo = next
            };
            db.Appointments.Add(a);
            await db.SaveChangesAsync();
            return Results.Created($"/api/appointments/{a.Id}", a);
        });

        g.MapPut("/appointments/{id:int}", async (int id, AppointmentInput input, AppDb db) =>
        {
            var a = await db.Appointments.FindAsync(id);
            if (a is null) return Results.NotFound();
            if (a.Date != input.Date)
                a.TokenNo = (await db.Appointments.Where(x => x.Date == input.Date).MaxAsync(x => (int?)x.TokenNo) ?? 0) + 1;
            a.Date = input.Date; a.Time = input.Time; a.Reason = input.Reason ?? "";
            if (!string.IsNullOrWhiteSpace(input.Status)) a.Status = input.Status;
            await db.SaveChangesAsync();
            return Results.Ok(a);
        });

        g.MapDelete("/appointments/{id:int}", async (int id, AppDb db) =>
        {
            await db.Appointments.Where(a => a.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
