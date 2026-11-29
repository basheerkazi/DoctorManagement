# ClinicDesk (source code)

- `server/` ASP.NET Core 10 Web API (Minimal APIs, EF Core, PostgreSQL via Npgsql, JWT login)
- `client/` React 19 + Vite frontend

## Run for development (Windows)
Needs: .NET 10 SDK, Node.js 22 LTS, PostgreSQL (all free).

```
cd server
dotnet run              # API on http://localhost:5080, creates DB on first run
cd ..\client
npm install
npm run dev             # UI on http://localhost:5173 (calls the API through a proxy)
```
Login: admin / admin123. Connection string is in `server/appsettings.json`.

## Build the ready-to-run app
```
cd client && npm run build            # puts the UI into server/wwwroot
cd ..\server
dotnet publish -c Release -r win-x64 --self-contained false -o ..\release\app
```
Then copy `Start-ClinicDesk.bat`, `Backup-Database.bat` and `README.txt` next to the `app` folder.

## Database changes
Schema is managed by EF Core migrations (`server/Data/Migrations`) and applied automatically at startup.
After changing models: `dotnet tool install -g dotnet-ef` then `dotnet ef migrations add <Name> -o Data/Migrations`.
