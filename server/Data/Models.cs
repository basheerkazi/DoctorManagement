namespace ClinicDesk.Api.Data;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Role { get; set; } = "Doctor";
}

public class ClinicSettings
{
    public int Id { get; set; }
    public string ClinicName { get; set; } = "My Clinic";
    public string DoctorName { get; set; } = "Dr. ";
    public string Qualification { get; set; } = "";
    public string RegistrationNo { get; set; } = "";
    public string Address { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string Timings { get; set; } = "";
    public decimal DefaultConsultationFee { get; set; } = 300;
    public string PrescriptionFooter { get; set; } = "Get well soon.";
}

public class Patient
{
    public int Id { get; set; }
    public string PatientCode { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Gender { get; set; } = "";
    public DateOnly? DateOfBirth { get; set; }
    public int? AgeYears { get; set; }
    public string Phone { get; set; } = "";
    public string Address { get; set; } = "";
    public string BloodGroup { get; set; } = "";
    public string Allergies { get; set; } = "";
    public string ChronicConditions { get; set; } = "";
    public string Notes { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Family grouping: patients with the same FamilyId belong to one family.
    public int? FamilyId { get; set; }
    public Family? Family { get; set; }
    public bool IsFamilyHead { get; set; }
    public string RelationToHead { get; set; } = ""; // Self, Spouse, Son, Daughter, ...
}

public class Family
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Appointment
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly? Time { get; set; }
    public int TokenNo { get; set; }
    public string Reason { get; set; } = "";
    public string Status { get; set; } = "Scheduled"; // Scheduled, Completed, Cancelled, NoShow
}

public class Visit
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }
    public DateTime VisitDate { get; set; } = DateTime.UtcNow;
    public string Complaints { get; set; } = "";
    public string Examination { get; set; } = "";
    public string BloodPressure { get; set; } = "";
    public string Pulse { get; set; } = "";
    public string Temperature { get; set; } = "";
    public string Weight { get; set; } = "";
    public string SpO2 { get; set; } = "";
    public string Diagnosis { get; set; } = "";
    public string Investigations { get; set; } = "";
    public string Advice { get; set; } = "";
    public DateOnly? FollowUpDate { get; set; }
    public List<PrescriptionItem> Items { get; set; } = new();
}

public class PrescriptionItem
{
    public int Id { get; set; }
    public int VisitId { get; set; }
    public string MedicineName { get; set; } = "";
    public string Treatment { get; set; } = "";   // how the medicine is taken, typed in by the doctor
    public string Quantity { get; set; } = "";
    // No longer entered; kept so prescriptions written earlier still show their dosage, timing, days and instructions.
    public string Dosage { get; set; } = "";
    public string Timing { get; set; } = "";
    public int? Days { get; set; }
    public string Instructions { get; set; } = "";
}

public class Medicine
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string GenericName { get; set; } = "";
    public string Form { get; set; } = "";        // Tablet, Syrup, ...
    public string Strength { get; set; } = "";
    public string DefaultDosage { get; set; } = "";
    public string DefaultTiming { get; set; } = "";
    public int? DefaultDays { get; set; }
    public bool IsActive { get; set; } = true;
}

// A vaccine given to a patient, with the details of the vaccine used (entered when it is given).
public class PatientVaccination
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }
    public string VaccineName { get; set; } = "";
    public string Brand { get; set; } = "";
    public string Manufacturer { get; set; } = "";
    public string BatchNo { get; set; } = "";
    public DateOnly? ManufactureDate { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public string DoseLabel { get; set; } = "";   // Dose 1, Dose 2, Booster, ...
    public DateOnly DateGiven { get; set; }
    public string Site { get; set; } = "";        // Left arm, Right thigh, ...
    public DateOnly? NextDueDate { get; set; }
    public string Notes { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Bill
{
    public int Id { get; set; }
    public string BillNo { get; set; } = "";
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }
    public int? VisitId { get; set; }
    public DateTime BillDate { get; set; } = DateTime.UtcNow;
    public decimal SubTotal { get; set; }
    public decimal Discount { get; set; }
    public decimal Total { get; set; }
    public decimal PaidAmount { get; set; }
    public string PaymentMode { get; set; } = "Cash"; // Cash, UPI, Card
    public string Notes { get; set; } = "";
    public List<BillItem> Items { get; set; } = new();
}

public class BillItem
{
    public int Id { get; set; }
    public int BillId { get; set; }
    public string Description { get; set; } = "";
    public decimal Quantity { get; set; } = 1;
    public decimal Rate { get; set; }
    public decimal Amount { get; set; }
}
