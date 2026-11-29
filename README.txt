ClinicDesk - clinic management app (single PC)
================================================

What it does
- Patient registration with ID, allergies, chronic conditions and full history
- Appointments with daily token numbers and a waiting queue
- Visits: vitals, complaints, diagnosis, prescription (medicine autocomplete), follow-up date
- Prescription printing (A4) with your clinic letterhead
- Bills and receipts (Cash / UPI / Card, discount, balance due)
- Medicine list with default dosage
- Reports: collection by day, payment mode, top diagnoses, new patients
- One login (default: admin / admin123, change it in Settings)

ONE-TIME SETUP (about 20 minutes, everything is free)
-----------------------------------------------------
1. Install PostgreSQL (free)
   - Download the Windows installer from https://www.postgresql.org/download/windows/
     (version 17 or 18).
   - During install, set the password for user "postgres". Easiest: use  postgres
     (if you choose another password, see step 3). Keep port 5432.
   - You can untick "Stack Builder" at the end.

2. Install the .NET 10 runtime (free)
   - Go to https://dotnet.microsoft.com/download/dotnet/10.0
   - Under "ASP.NET Core Runtime", download the Windows x64 "Hosting Bundle" or "Installer"
     and install it.

3. Only if your postgres password is NOT "postgres":
   - Open  app\appsettings.json  in Notepad and change  Password=postgres  to your password.
   - Also change  set PGPASSWORD=postgres  in Backup-Database.bat.

4. Double-click  Start-ClinicDesk.bat
   - First start creates the database automatically.
   - Your browser opens http://localhost:5080
   - Log in with  admin / admin123
   - Go to Settings: enter clinic name, doctor name, address, fee. Change the password.

DAILY USE
---------
- Double-click Start-ClinicDesk.bat and keep the black window open (you can minimise it).
- Close that window at the end of the day to stop the app.
- Tip: right-click Start-ClinicDesk.bat > Send to > Desktop (create shortcut).
- To print: on the prescription or receipt page click Print. In the print dialog,
  turn off "Headers and footers" for a clean page.

BACKUP (important)
------------------
- Double-click Backup-Database.bat once a day. Files go into the "backups" folder.
- Copy that folder to a pen drive or Google Drive regularly.
- To restore a backup, use pgAdmin (installed with PostgreSQL): right-click the
  clinicdesk database > Restore > pick the .backup file.

TROUBLESHOOTING
---------------
- "password authentication failed": the password in app\appsettings.json does not match
  your PostgreSQL password (step 3).
- "Failed to connect to localhost:5432": PostgreSQL service is not running. Open
  Windows "Services", find postgresql-x64-NN, click Start.
- "You must install .NET to run this application": do step 2.
- Port 5080 busy: in app\appsettings.json change "Urls": "http://localhost:5080" to
  another port like 5090, then open that address in the browser.
- Forgot the login password: in pgAdmin run on the clinicdesk database:
    DELETE FROM "Users";
  then restart the app. It recreates admin / admin123.
