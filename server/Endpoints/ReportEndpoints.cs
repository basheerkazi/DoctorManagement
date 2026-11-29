using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class ReportEndpoints
{
    public static void MapReports(this RouteGroupBuilder g)
    {
        g.MapGet("/reports/dashboard", async (AppDb db) =>
        {
            var today = Dates.Today;
            var (f, t) = Dates.LocalRangeToUtc(today, today);
            var monthStart = new DateOnly(today.Year, today.Month, 1);
            var (mf, mt) = Dates.LocalRangeToUtc(monthStart, today);
            return new
            {
                totalPatients = await db.Patients.CountAsync(),
                newPatientsToday = await db.Patients.CountAsync(p => p.CreatedAt >= f && p.CreatedAt < t),
                appointmentsToday = await db.Appointments.CountAsync(a => a.Date == today && a.Status != "Cancelled"),
                waitingToday = await db.Appointments.CountAsync(a => a.Date == today && a.Status == "Scheduled"),
                visitsToday = await db.Visits.CountAsync(v => v.VisitDate >= f && v.VisitDate < t),
                collectionToday = await db.Bills.Where(b => b.BillDate >= f && b.BillDate < t).SumAsync(b => (decimal?)b.PaidAmount) ?? 0,
                collectionMonth = await db.Bills.Where(b => b.BillDate >= mf && b.BillDate < mt).SumAsync(b => (decimal?)b.PaidAmount) ?? 0,
                followUpsToday = await db.Visits.Include(v => v.Patient).Where(v => v.FollowUpDate == today)
                    .Select(v => new { v.Id, v.PatientId, v.Patient!.FullName, v.Patient.Phone, v.Diagnosis }).ToListAsync()
            };
        });

        g.MapGet("/reports/summary", async (DateOnly from, DateOnly to, AppDb db) =>
        {
            var (f, t) = Dates.LocalRangeToUtc(from, to);
            var bills = await db.Bills.Where(b => b.BillDate >= f && b.BillDate < t)
                .Select(b => new { b.BillDate, b.Total, b.PaidAmount, b.Discount, b.PaymentMode }).ToListAsync();
            var visits = await db.Visits.Where(v => v.VisitDate >= f && v.VisitDate < t)
                .Select(v => new { v.VisitDate, v.Diagnosis }).ToListAsync();
            var newPatients = await db.Patients.CountAsync(p => p.CreatedAt >= f && p.CreatedAt < t);

            var daily = bills.GroupBy(b => Dates.ToLocalDate(b.BillDate))
                .Select(gr => new { date = gr.Key, bills = gr.Count(), billed = gr.Sum(x => x.Total), collected = gr.Sum(x => x.PaidAmount) })
                .OrderBy(x => x.date).ToList();
            var byMode = bills.GroupBy(b => b.PaymentMode)
                .Select(gr => new { mode = gr.Key, amount = gr.Sum(x => x.PaidAmount), count = gr.Count() }).ToList();
            var topDiagnoses = visits.Where(v => !string.IsNullOrWhiteSpace(v.Diagnosis))
                .GroupBy(v => v.Diagnosis.Trim().ToLower())
                .Select(gr => new { diagnosis = gr.Key, count = gr.Count() })
                .OrderByDescending(x => x.count).Take(10).ToList();

            return new
            {
                from, to,
                totalBilled = bills.Sum(b => b.Total),
                totalCollected = bills.Sum(b => b.PaidAmount),
                totalDiscount = bills.Sum(b => b.Discount),
                totalDue = bills.Sum(b => Math.Max(0, b.Total - b.PaidAmount)),
                billCount = bills.Count,
                visitCount = visits.Count,
                newPatients,
                daily, byMode, topDiagnoses
            };
        });
    }
}
