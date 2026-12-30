import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./db.js";

export const auth = Router();

// Authentication middleware
export const requireAuth = (role) => (req, res, next) => {
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Login required" });
  }

  if (role && req.user.role !== role) {
    return res.status(403).json({ error: "Forbidden" });
  }

  next();
};

// Convert HC-000001 to database sequence 1
const toSeq = (id) => (/^HC-\d{6,}$/.test(id) ? Number(id.slice(3)) : null);

// Follow merged patient records to their surviving record
async function findMaster(seq) {
  if (seq === null) return null;

  const patient = await prisma.patient.findUnique({
    where: { seq },
  });

  if (!patient) return null;

  if (patient.mergedIntoId) {
    return findMaster(patient.mergedIntoId);
  }

  return patient;
}

// Normalize phone numbers for comparison
const normalizePhone = (phone) => String(phone ?? "").replace(/\D/g, "");

// --------------------------------------------------
// PATIENT REGISTRATION
// Existing patient creates a portal account.
// Does NOT create another patient record.
// --------------------------------------------------

auth.post("/register", async (req, res) => {
  try {
    const { hidabId, birthDate, phone, email, password } = req.body ?? {};

    // Validate required fields
    if (
      !hidabId ||
      !birthDate ||
      !phone ||
      !email ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        error: "All fields are required.",
      });
    }

    const id = String(hidabId).trim().toUpperCase();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!/^HC-\d{6,}$/.test(id)) {
      return res.status(400).json({
        error: "Invalid HidabCare ID. Example: HC-000001.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "Password must contain at least 8 characters.",
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({
        error: "Enter a valid email address.",
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate))) {
      return res.status(400).json({
        error: "Birth date must use YYYY-MM-DD.",
      });
    }

    // Check email availability
    const existingEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingEmail) {
      return res.status(409).json({
        error: "This email is already registered.",
      });
    }

    // Find existing M1 patient
    const seq = toSeq(id);
    const patient = await findMaster(seq);

    if (!patient) {
      return res.status(404).json({
        error: "Patient record not found. Check your HidabCare ID.",
      });
    }

    const masterId = `HC-${String(patient.seq).padStart(6, "0")}`;

    // Verify date of birth
    const storedBirthDate = patient.birthDate.toISOString().slice(0, 10);

    if (storedBirthDate !== String(birthDate)) {
      return res.status(403).json({
        error: "Patient information could not be verified.",
      });
    }

    // Phone must already exist in the patient record
    if (!patient.phone) {
      return res.status(409).json({
        error:
          "No phone number is registered for this patient. Please contact clinic staff.",
      });
    }

    if (normalizePhone(patient.phone) !== normalizePhone(phone)) {
      return res.status(403).json({
        error: "Patient information could not be verified.",
      });
    }

    // Prevent multiple accounts for the same patient
    const existingAccount = await prisma.user.findUnique({
      where: { patientId: masterId },
    });

    if (existingAccount) {
      return res.status(409).json({
        error:
          "An account is already linked to this patient ID. Please log in or contact support.",
      });
    }

    // Create account linked to the EXISTING patient
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        role: "PATIENT",
        patientId: masterId,
      },
    });

    return res.status(201).json({
      message: "Account created successfully. You can now log in.",
      hidabId: masterId,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        error: "This email or patient ID is already linked to an account.",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      error: "Could not create your account.",
    });
  }
});

// --------------------------------------------------
// LOGIN
// --------------------------------------------------

auth.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  const normalizedEmail = String(email ?? "")
    .trim()
    .toLowerCase();

  const user =
    normalizedEmail ?
      await prisma.user.findUnique({
        where: { email: normalizedEmail },
      })
    : null;

  if (
    !user ||
    !(await bcrypt.compare(String(password ?? ""), user.passwordHash))
  ) {
    return res.status(401).json({
      error: "Wrong email or password.",
    });
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      patientId: user.patientId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  res.json({
    token,
    role: user.role,
    hidabId: user.patientId,
  });
});
