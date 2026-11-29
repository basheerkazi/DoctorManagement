using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class MedicineEndpoints
{
    public static void MapMedicines(this RouteGroupBuilder g)
    {
        g.MapGet("/medicines", async (string? q, bool? all, AppDb db) =>
        {
            var query = db.Medicines.AsQueryable();
            if (all != true) query = query.Where(m => m.IsActive);
            if (!string.IsNullOrWhiteSpace(q))
            {
                var t = q.Trim().ToLower();
                query = query.Where(m => m.Name.ToLower().Contains(t) || m.GenericName.ToLower().Contains(t));
            }
            return await query.OrderBy(m => m.Name).Take(200).ToListAsync();
        });

        g.MapPost("/medicines", async (Medicine m, AppDb db) =>
        {
            if (string.IsNullOrWhiteSpace(m.Name)) return Results.BadRequest(new { error = "Name is required" });
            m.Id = 0;
            db.Medicines.Add(m);
            await db.SaveChangesAsync();
            return Results.Created($"/api/medicines/{m.Id}", m);
        });

        g.MapPut("/medicines/{id:int}", async (int id, Medicine input, AppDb db) =>
        {
            var m = await db.Medicines.FindAsync(id);
            if (m is null) return Results.NotFound();
            input.Id = id;
            db.Entry(m).CurrentValues.SetValues(input);
            await db.SaveChangesAsync();
            return Results.Ok(m);
        });

        g.MapDelete("/medicines/{id:int}", async (int id, AppDb db) =>
        {
            await db.Medicines.Where(m => m.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
