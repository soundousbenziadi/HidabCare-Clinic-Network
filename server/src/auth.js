import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./db.js";
import { createPatient } from "./m1client.js";

export const auth = Router();

// Middleware: requireAuth() = any logged-in user, requireAuth("STAFF") = staff only
export const requireAuth = (role) => (req, res, next) => {
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Login required" });
  }
  if (role && req.user.role !== role) return res.status(403).json({ error: "Forbidden" });
  next();
};

// Patient sign-up only. Staff accounts come from the seed script.
auth.post("/register", async (req, res) => {
  const { email, password, firstName, lastName, birthDate, phone } = req.body ?? {};
  if (!email || typeof password !== "string" || password.length < 8)
    return res.status(400).json({ error: "email and a password of 8+ characters are required" });
  if (await prisma.user.findUnique({ where: { email: String(email) } }))
    return res.status(409).json({ error: "Email already registered" });

  // Always a new record: never attach a stranger to an existing file.
  // Staff merge duplicates after checking identity.
  const created = await createPatient({ firstName, lastName, birthDate, phone });
  if (!created.ok) return res.status(created.status).json(created.body);

  await prisma.user.create({
    data: { email, passwordHash: await bcrypt.hash(password, 10), patientId: created.body.hidabId },
  });
  res.status(201).json({ hidabId: created.body.hidabId });
});

auth.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = email ? await prisma.user.findUnique({ where: { email: String(email) } }) : null;
  if (!user || !(await bcrypt.compare(String(password ?? ""), user.passwordHash)))
    return res.status(401).json({ error: "Wrong email or password" });

  const token = jwt.sign(
    { sub: user.id, role: user.role, patientId: user.patientId },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );
  res.json({ token, role: user.role, hidabId: user.patientId });
});
