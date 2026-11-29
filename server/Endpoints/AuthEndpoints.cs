using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ClinicDesk.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace ClinicDesk.Api.Endpoints;

public record LoginRequest(string Username, string Password);
public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public static class AuthEndpoints
{
    public static void MapAuth(this RouteGroupBuilder api, string jwtKey)
    {
        api.MapPost("/auth/login", async (LoginRequest req, AppDb db) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(u => u.Username == req.Username.Trim().ToLower());
            if (user is null || !BCryptLite.Verify(req.Password, user.PasswordHash))
                return Results.Json(new { error = "Wrong username or password" }, statusCode: 401);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.Role, user.Role)
            };
            var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)), SecurityAlgorithms.HmacSha256);
            var token = new JwtSecurityToken(claims: claims, expires: DateTime.UtcNow.AddHours(12), signingCredentials: creds);
            return Results.Ok(new
            {
                token = new JwtSecurityTokenHandler().WriteToken(token),
                user = new { user.Id, user.Username, user.FullName, user.Role }
            });
        });

        api.MapPost("/auth/change-password", async (ChangePasswordRequest req, ClaimsPrincipal me, AppDb db) =>
        {
            var id = int.Parse(me.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var user = await db.Users.FindAsync(id);
            if (user is null) return Results.NotFound();
            if (!BCryptLite.Verify(req.CurrentPassword, user.PasswordHash))
                return Results.BadRequest(new { error = "Current password is wrong" });
            if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
                return Results.BadRequest(new { error = "New password must be at least 6 characters" });
            user.PasswordHash = BCryptLite.Hash(req.NewPassword);
            await db.SaveChangesAsync();
            return Results.Ok(new { ok = true });
        }).RequireAuthorization();
    }
}
