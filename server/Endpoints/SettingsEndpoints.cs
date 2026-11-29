using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Endpoints;

public static class SettingsEndpoints
{
    public static void MapSettings(this RouteGroupBuilder g)
    {
        g.MapGet("/settings", async (AppDb db) => await db.Settings.FirstAsync());
        g.MapPut("/settings", async (ClinicSettings input, AppDb db) =>
        {
            var s = await db.Settings.FirstAsync();
            input.Id = s.Id;
            db.Entry(s).CurrentValues.SetValues(input);
            await db.SaveChangesAsync();
            return Results.Ok(s);
        });
    }
}
