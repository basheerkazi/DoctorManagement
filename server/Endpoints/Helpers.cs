namespace ClinicDesk.Api.Endpoints;

public static class Dates
{
    /// Converts a local calendar date range (inclusive) into a UTC range [from, to).
    public static (DateTime fromUtc, DateTime toUtc) LocalRangeToUtc(DateOnly from, DateOnly to)
    {
        var f = DateTime.SpecifyKind(from.ToDateTime(TimeOnly.MinValue), DateTimeKind.Local).ToUniversalTime();
        var t = DateTime.SpecifyKind(to.AddDays(1).ToDateTime(TimeOnly.MinValue), DateTimeKind.Local).ToUniversalTime();
        return (f, t);
    }

    public static DateOnly Today => DateOnly.FromDateTime(DateTime.Now);
    public static DateOnly ToLocalDate(DateTime utc) => DateOnly.FromDateTime(utc.ToLocalTime());
    public static DateTime ToUtc(DateTime d) => d.Kind switch
    {
        DateTimeKind.Utc => d,
        DateTimeKind.Local => d.ToUniversalTime(),
        _ => DateTime.SpecifyKind(d, DateTimeKind.Local).ToUniversalTime()
    };
}
