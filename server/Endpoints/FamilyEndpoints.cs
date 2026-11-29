using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public record NewFamilyMember(string FullName, string? Gender, int? AgeYears, DateOnly? DateOfBirth, string? Phone, string? Relation);
public record FamilyUpdate(int? LinkToPatientId, bool IsHead, string? Relation, List<NewFamilyMember>? NewMembers);

public static class FamilyEndpoints
{
    public static void MapFamily(this RouteGroupBuilder g)
    {
        // Set family details for a patient in one step:
        // join another patient's family, mark as head, set relation, and add new members.
        g.MapPut("/patients/{id:int}/family", async (int id, FamilyUpdate req, AppDb db) =>
        {
            var p = await db.Patients.FindAsync(id);
            if (p is null) return Results.NotFound();
            await using var tx = await db.Database.BeginTransactionAsync();

            if (req.LinkToPatientId is int otherId && otherId != id)
            {
                var other = await db.Patients.FindAsync(otherId);
                if (other is null) return Results.BadRequest(new { error = "Family member not found" });
                if (other.FamilyId is null)
                {
                    var f = new Family();
                    db.Families.Add(f);
                    await db.SaveChangesAsync();
                    other.FamilyId = f.Id; other.IsFamilyHead = true; other.RelationToHead = "Self";
                }
                if (p.FamilyId != other.FamilyId) p.IsFamilyHead = false;
                p.FamilyId = other.FamilyId;
            }
            else if (p.FamilyId is null && (req.IsHead || req.NewMembers?.Any(m => !string.IsNullOrWhiteSpace(m.FullName)) == true))
            {
                var f = new Family();
                db.Families.Add(f);
                await db.SaveChangesAsync();
                p.FamilyId = f.Id;
                if (!await db.Patients.AnyAsync(x => x.FamilyId == f.Id && x.IsFamilyHead)) req = req with { IsHead = true };
            }

            if (req.IsHead && p.FamilyId is not null)
            {
                await db.Patients.Where(x => x.FamilyId == p.FamilyId && x.Id != id)
                    .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsFamilyHead, false)
                        .SetProperty(x => x.RelationToHead, x => x.RelationToHead == "Self" ? "" : x.RelationToHead));
                p.IsFamilyHead = true;
                p.RelationToHead = "Self";
            }
            else if (p.FamilyId is not null)
            {
                p.IsFamilyHead = false;
                if (!string.IsNullOrWhiteSpace(req.Relation)) p.RelationToHead = req.Relation.Trim();
            }
            await db.SaveChangesAsync();

            var created = new List<Patient>();
            foreach (var m in req.NewMembers ?? new())
            {
                if (string.IsNullOrWhiteSpace(m.FullName)) continue;
                var np = new Patient
                {
                    FullName = m.FullName.Trim(), Gender = m.Gender ?? "", AgeYears = m.AgeYears, DateOfBirth = m.DateOfBirth,
                    Phone = string.IsNullOrWhiteSpace(m.Phone) ? p.Phone : m.Phone.Trim(), Address = p.Address,
                    FamilyId = p.FamilyId, RelationToHead = m.Relation ?? "", IsFamilyHead = false,
                    PatientCode = "TEMP-" + Guid.NewGuid().ToString("N")
                };
                db.Patients.Add(np);
                created.Add(np);
            }
            if (created.Count > 0)
            {
                await db.SaveChangesAsync();
                foreach (var np in created) np.PatientCode = $"P{np.Id:D5}";
                await db.SaveChangesAsync();
            }
            await tx.CommitAsync();
            return Results.Ok(p);
        });

        // Remove a patient from their family
        g.MapDelete("/patients/{id:int}/family", async (int id, AppDb db) =>
        {
            var p = await db.Patients.FindAsync(id);
            if (p is null) return Results.NotFound();
            p.FamilyId = null; p.IsFamilyHead = false; p.RelationToHead = "";
            await db.SaveChangesAsync();
            return Results.Ok(p);
        });
    }
}
