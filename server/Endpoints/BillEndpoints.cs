using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class BillEndpoints
{
    static void Calculate(Bill b)
    {
        b.Items = b.Items.Where(i => !string.IsNullOrWhiteSpace(i.Description)).ToList();
        foreach (var i in b.Items)
        {
            if (i.Quantity <= 0) i.Quantity = 1;
            i.Amount = Math.Round(i.Quantity * i.Rate, 2);
        }
        b.SubTotal = b.Items.Sum(i => i.Amount);
        b.Discount = Math.Clamp(b.Discount, 0, b.SubTotal);
        b.Total = b.SubTotal - b.Discount;
        if (b.PaidAmount < 0) b.PaidAmount = 0;
    }

    public static void MapBills(this RouteGroupBuilder g)
    {
        g.MapGet("/bills", async (DateOnly? from, DateOnly? to, AppDb db) =>
        {
            var (f, t) = Dates.LocalRangeToUtc(from ?? Dates.Today, to ?? Dates.Today);
            return await db.Bills.Include(b => b.Patient).Where(b => b.BillDate >= f && b.BillDate < t)
                .OrderByDescending(b => b.BillDate).ToListAsync();
        });

        g.MapGet("/bills/{id:int}", async (int id, AppDb db) =>
            await db.Bills.Include(b => b.Items).Include(b => b.Patient).FirstOrDefaultAsync(b => b.Id == id)
                is { } b ? Results.Ok(b) : Results.NotFound());

        g.MapPost("/bills", async (Bill b, AppDb db) =>
        {
            if (!await db.Patients.AnyAsync(p => p.Id == b.PatientId))
                return Results.BadRequest(new { error = "Patient not found" });
            b.Id = 0; b.Patient = null;
            b.BillDate = b.BillDate == default ? DateTime.UtcNow : Dates.ToUtc(b.BillDate);
            foreach (var i in b.Items) { i.Id = 0; i.BillId = 0; }
            Calculate(b);
            if (b.Items.Count == 0) return Results.BadRequest(new { error = "Add at least one item" });
            b.BillNo = "TEMP-" + Guid.NewGuid().ToString("N");
            db.Bills.Add(b);
            await db.SaveChangesAsync();
            b.BillNo = $"B{DateTime.Now:yy}-{b.Id:D5}";
            await db.SaveChangesAsync();
            return Results.Created($"/api/bills/{b.Id}", b);
        });

        g.MapPut("/bills/{id:int}", async (int id, Bill input, AppDb db) =>
        {
            var b = await db.Bills.Include(x => x.Items).FirstOrDefaultAsync(x => x.Id == id);
            if (b is null) return Results.NotFound();
            Calculate(input);
            if (input.Items.Count == 0) return Results.BadRequest(new { error = "Add at least one item" });
            b.Discount = input.Discount; b.SubTotal = input.SubTotal; b.Total = input.Total;
            b.PaidAmount = input.PaidAmount; b.PaymentMode = input.PaymentMode; b.Notes = input.Notes;
            db.BillItems.RemoveRange(b.Items);
            b.Items = input.Items.Select(i => { i.Id = 0; i.BillId = id; return i; }).ToList();
            await db.SaveChangesAsync();
            return Results.Ok(b);
        });

        g.MapDelete("/bills/{id:int}", async (int id, AppDb db) =>
        {
            await db.Bills.Where(b => b.Id == id).ExecuteDeleteAsync();
            return Results.NoContent();
        });
    }
}
