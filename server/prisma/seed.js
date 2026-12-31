// FAKE DATA ONLY
import bcrypt from "bcryptjs";
import { prisma } from "../src/db.js";

async function main() {
  // Old lab reports would point to old patient IDs
  await prisma.$executeRawUnsafe("DROP TABLE IF EXISTS lab.reports");
  await prisma.$executeRawUnsafe(`TRUNCATE auth."User", identity."PatientIdentifier", identity."Patient",
    appointments."Appointment", appointments."Slot", appointments."Doctor", appointments."Clinic"
    RESTART IDENTITY CASCADE`);

  const clinics = [
    ["Sétif Centre", "Dr A. Meziane"],
    ["El Eulma", "Dr K. Saadi"],
    ["Aïn Oulmene", "Dr S. Haddad"],
  ];
  for (const [name, doctor] of clinics) {
    const clinic = await prisma.clinic.create({ data: { name } });
    const d = await prisma.doctor.create({
      data: { name: doctor, clinicId: clinic.id },
    });
    // Slots for the next 14 days, 09:00 to 11:30 Algerian time, no Friday
    const slots = [];
    for (let i = 1; i <= 14; i++) {
      const day = new Date(Date.now() + i * 86400000);
      if (day.getUTCDay() === 5) continue;
      const date = day.toISOString().slice(0, 10);
      for (const t of ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"])
        slots.push({
          doctorId: d.id,
          startsAt: new Date(`${date}T${t}:00+01:00`),
        });
    }
    await prisma.slot.createMany({ data: slots });
  }

  // Amina matches the mock lab sample. The second record is a deliberate duplicate to merge.

  const people = [
    ["Amina", "BENALI", "1985-03-12", "0550000001"],
    ["Amina", "BEN ALI", "1985-03-12", "0550000002"],
    ["Yacine", "BOUZID", "1992-07-30", "0550000003"],
    ["Sara", "Nour", "1990-01-01", "0550000004"],
  ];

  for (const [firstName, lastName, birthDate, phone] of people) {
    await prisma.patient.create({
      data: {
        firstName,
        lastName,
        birthDate: new Date(birthDate),
        phone,
      },
    });
  }

  const passwordHash = await bcrypt.hash("1234", 10);
  await prisma.user.createMany({
    data: [
      { email: "staff@hidabcare.com", passwordHash, role: "STAFF" },
      {
        email: "amina@gmail.com",
        passwordHash,
        role: "PATIENT",
        patientId: "HC-000001",
      },
    ],
  });
  console.log("Seed done");
}

main().finally(() => prisma.$disconnect());
