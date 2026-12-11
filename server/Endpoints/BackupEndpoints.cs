using System.Diagnostics;
using System.Text.RegularExpressions;
using Npgsql;

namespace ClinicDesk.Api.Endpoints;

// Database backups made from the app with PostgreSQL's pg_dump. Each backup is one file in the backup folder
// (Backup:Folder in appsettings.json, default "backups" next to the app) and can be restored with pg_restore.
public static partial class BackupEndpoints
{
    [GeneratedRegex(@"^clinicdesk_\d{4}-\d{2}-\d{2}_\d{6}\.backup$")]
    private static partial Regex BackupName();

    static string Folder(IConfiguration cfg, IWebHostEnvironment env)
    {
        var f = cfg["Backup:Folder"];
        var dir = string.IsNullOrWhiteSpace(f) ? Path.Combine(env.ContentRootPath, "backups") : Path.GetFullPath(f, env.ContentRootPath);
        Directory.CreateDirectory(dir);
        return dir;
    }

    // Backup:PgDump in appsettings.json, else the newest PostgreSQL install in Program Files, else pg_dump on the PATH
    static string PgDump(IConfiguration cfg)
    {
        var configured = cfg["Backup:PgDump"];
        if (!string.IsNullOrWhiteSpace(configured)) return configured;
        var root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "PostgreSQL");
        if (Directory.Exists(root))
        {
            var found = Directory.GetDirectories(root)
                .Select(d => Path.Combine(d, "bin", "pg_dump.exe")).Where(File.Exists)
                .OrderByDescending(p => int.TryParse(Path.GetFileName(Path.GetDirectoryName(Path.GetDirectoryName(p))), out var v) ? v : 0)
                .FirstOrDefault();
            if (found is not null) return found;
        }
        return "pg_dump";
    }

    static object Info(FileInfo f) => new { name = f.Name, size = f.Length, createdAt = f.LastWriteTimeUtc };

    public static void MapBackups(this RouteGroupBuilder g)
    {
        g.MapGet("/backups", (IConfiguration cfg, IWebHostEnvironment env) =>
            new DirectoryInfo(Folder(cfg, env)).GetFiles("clinicdesk_*.backup")
                .OrderByDescending(f => f.LastWriteTimeUtc).Select(Info));

        // Makes a full backup of the database now
        g.MapPost("/backups", async (IConfiguration cfg, IWebHostEnvironment env) =>
        {
            var cs = new NpgsqlConnectionStringBuilder(cfg.GetConnectionString("Default"));
            var file = Path.Combine(Folder(cfg, env), $"clinicdesk_{DateTime.Now:yyyy-MM-dd_HHmmss}.backup");
            var psi = new ProcessStartInfo(PgDump(cfg))
            {
                RedirectStandardError = true, RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true,
            };
            foreach (var a in new[] { "-h", cs.Host ?? "localhost", "-p", cs.Port.ToString(), "-U", cs.Username ?? "postgres",
                         "-F", "c", "-f", file, cs.Database ?? "clinicdesk" })
                psi.ArgumentList.Add(a);
            psi.Environment["PGPASSWORD"] = cs.Password ?? "";

            Process? p;
            try { p = Process.Start(psi); }
            catch (Exception ex)
            {
                return Results.BadRequest(new { error = "Could not run pg_dump (is PostgreSQL installed? set Backup:PgDump in appsettings.json): " + ex.Message });
            }
            if (p is null) return Results.BadRequest(new { error = "Could not run pg_dump" });
            using (p)
            {
                var stderr = p.StandardError.ReadToEndAsync();
                using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(10));
                try { await p.WaitForExitAsync(timeout.Token); }
                catch (OperationCanceledException) { p.Kill(true); }
                if (!p.HasExited || p.ExitCode != 0)
                {
                    if (File.Exists(file)) File.Delete(file);
                    var msg = (await stderr).Trim();
                    return Results.BadRequest(new { error = "Backup failed: " + (msg.Length > 0 ? msg : "pg_dump did not finish") });
                }
            }
            return Results.Ok(Info(new FileInfo(file)));
        });

        g.MapGet("/backups/{name}", (string name, IConfiguration cfg, IWebHostEnvironment env) =>
        {
            if (!BackupName().IsMatch(name)) return Results.NotFound();
            var path = Path.Combine(Folder(cfg, env), name);
            return File.Exists(path) ? Results.File(path, "application/octet-stream", name) : Results.NotFound();
        });

        g.MapDelete("/backups/{name}", (string name, IConfiguration cfg, IWebHostEnvironment env) =>
        {
            if (!BackupName().IsMatch(name)) return Results.NotFound();
            var path = Path.Combine(Folder(cfg, env), name);
            if (File.Exists(path)) File.Delete(path);
            return Results.NoContent();
        });
    }
}
