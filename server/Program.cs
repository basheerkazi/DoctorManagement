using System.Text;
using ClinicDesk.Api.Data;
using ClinicDesk.Api.Endpoints;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

// Can run as a Windows service (installed by Install-Service.bat) so it starts with the PC.
// A service starts in System32, so its files (appsettings.json, wwwroot, jwt.key) are looked up next to the app instead.
var asService = Microsoft.Extensions.Hosting.WindowsServices.WindowsServiceHelpers.IsWindowsService();
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = asService ? AppContext.BaseDirectory : null,
});
builder.Host.UseWindowsService(o => o.ServiceName = "ClinicDesk");

builder.Services.AddDbContext<AppDb>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// Use the key from appsettings.json, or create a random one on first run and keep it in jwt.key
var jwtKey = builder.Configuration["Jwt:Key"] ?? "";
if (jwtKey.Length < 32 || jwtKey.StartsWith("CHANGE-THIS"))
{
    var keyFile = Path.Combine(AppContext.BaseDirectory, "jwt.key");
    if (!File.Exists(keyFile))
        File.WriteAllText(keyFile, Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48)));
    jwtKey = File.ReadAllText(keyFile).Trim();
}
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o => o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        ClockSkew = TimeSpan.FromMinutes(1)
    });
builder.Services.AddAuthorization();
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

// Create or upgrade the database on startup, then add default data.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.Migrate();
    Seed.Run(db);
}

app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

var api = app.MapGroup("/api");
api.MapAuth(jwtKey);
var secured = api.MapGroup("").RequireAuthorization();
secured.MapSettings();
secured.MapPatients();
secured.MapAppointments();
secured.MapVisits();
secured.MapMedicines();
secured.MapVaccinations();
secured.MapBills();
secured.MapReports();
secured.MapBackups();

// React app routes fall back to index.html
app.MapFallbackToFile("index.html");

app.Run();
