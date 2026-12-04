using Microsoft.EntityFrameworkCore;

namespace ClinicDesk.Api.Data;

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<ClinicSettings> Settings => Set<ClinicSettings>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Family> Families => Set<Family>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Visit> Visits => Set<Visit>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();
    public DbSet<Medicine> Medicines => Set<Medicine>();
    public DbSet<PatientVaccination> PatientVaccinations => Set<PatientVaccination>();
    public DbSet<Bill> Bills => Set<Bill>();
    public DbSet<BillItem> BillItems => Set<BillItem>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(x => x.Username).IsUnique();
        b.Entity<Patient>().HasIndex(x => x.PatientCode).IsUnique();
        b.Entity<Patient>().HasIndex(x => x.Phone);
        b.Entity<Patient>().HasIndex(x => x.FullName);
        b.Entity<Patient>().HasOne(x => x.Family).WithMany().HasForeignKey(x => x.FamilyId).OnDelete(DeleteBehavior.SetNull);
        b.Entity<Bill>().HasIndex(x => x.BillNo).IsUnique();
        b.Entity<Medicine>().HasIndex(x => x.Name);
        b.Entity<Appointment>().HasIndex(x => x.Date);
        foreach (var p in b.Model.GetEntityTypes().SelectMany(t => t.GetProperties())
                     .Where(p => p.ClrType == typeof(decimal) || p.ClrType == typeof(decimal?)))
        { p.SetPrecision(12); p.SetScale(2); }
    }
}

public static class Seed
{
    public static void Run(AppDb db)
    {
        if (!db.Users.Any())
            db.Users.Add(new User { Username = "admin", FullName = "Doctor", Role = "Doctor",
                PasswordHash = BCryptLite.Hash("admin123") });
        if (!db.Settings.Any()) db.Settings.Add(new ClinicSettings());
        if (!db.Medicines.Any())
        {
            db.Medicines.AddRange(
                new Medicine { Name = "Paracetamol 500", GenericName = "Paracetamol", Form = "Tablet", Strength = "500 mg", DefaultDosage = "1-1-1", DefaultTiming = "After food", DefaultDays = 3 },
                new Medicine { Name = "Cetirizine 10", GenericName = "Cetirizine", Form = "Tablet", Strength = "10 mg", DefaultDosage = "0-0-1", DefaultTiming = "After food", DefaultDays = 5 },
                new Medicine { Name = "Pantoprazole 40", GenericName = "Pantoprazole", Form = "Tablet", Strength = "40 mg", DefaultDosage = "1-0-0", DefaultTiming = "Before food", DefaultDays = 5 },
                new Medicine { Name = "ORS", GenericName = "Oral rehydration salts", Form = "Sachet", Strength = "", DefaultDosage = "As needed", DefaultTiming = "", DefaultDays = 3 });
        }
        db.SaveChanges();
    }
}
