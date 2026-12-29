import { Router } from "express";
import { prisma } from "./db.js";
import { requireAuth } from "./auth.js";
import { getPatient } from "./m1client.js";

export const m2 = Router();

const slotInfo = { slot: { include: { doctor: { include: { clinic: true } } } } };

// One day in Algeria (UTC+1)
function dayRange(date) {
  const from = new Date(`${date}T00:00:00+01:00`);
  if (isNaN(from)) return null;
  return { gte: from, lt: new Date(from.getTime() + 24 * 60 * 60 * 1000) };
}

m2.get("/doctors", requireAuth(), async (req, res) => {
  res.json(await prisma.doctor.findMany({ include: { clinic: true } }));
});

// Free slots: ?clinicId=1&doctorId=2&date=2027-01-10
m2.get("/slots", requireAuth(), async (req, res) => {
  const { clinicId, doctorId, date } = req.query;
  const where = { isBooked: false, startsAt: { gt: new Date() } };
  if (doctorId) where.doctorId = Number(doctorId) || 0;
  if (clinicId) where.doctor = { clinicId: Number(clinicId) || 0 };
  if (date) {
    const range = dayRange(date);
    if (!range) return res.status(400).json({ error: "Bad date" });
    where.AND = [{ startsAt: range }];
  }
  res.json(await prisma.slot.findMany({ where, orderBy: { startsAt: "asc" }, take: 100 }));
});

m2.post("/appointments", requireAuth(), async (req, res) => {
  const slotId = Number(req.body?.slotId);
  const wanted = req.user.role === "STAFF" ? req.body?.patientId : req.user.patientId;
  if (!Number.isInteger(slotId) || !wanted)
    return res.status(400).json({ error: "slotId (and patientId for staff) required" });

  const patient = await getPatient(wanted, req.headers.authorization); // M1's API
  if (!patient.ok) return res.status(patient.status).json(patient.body);

  // No double booking: the update succeeds only if the slot is still free.
  // PostgreSQL locks the row, so two simultaneous requests cannot both win.
  const appointment = await prisma.$transaction(async (tx) => {
    const { count } = await tx.slot.updateMany({
      where: { id: slotId, isBooked: false, startsAt: { gt: new Date() } },
      data: { isBooked: true },
    });
    if (count === 0) return null;
    return tx.appointment.create({ data: { slotId, patientId: patient.body.hidabId } });
  });

  if (!appointment) return res.status(409).json({ error: "Slot not available" });
  res.status(201).json(appointment);
});

// A patient's own appointments, including those booked under merged IDs
m2.get("/appointments/mine", requireAuth("PATIENT"), async (req, res) => {
  const patient = await getPatient(req.user.patientId, req.headers.authorization);
  if (!patient.ok) return res.status(patient.status).json(patient.body);
  const ids = [patient.body.hidabId, ...patient.body.aliases];
  res.json(await prisma.appointment.findMany({ where: { patientId: { in: ids } }, include: slotInfo }));
});

m2.patch("/appointments/:id/cancel", requireAuth(), async (req, res) => {
  const id = Number(req.params.id) || 0;
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) return res.status(404).json({ error: "Not found" });

  if (req.user.role !== "STAFF") {
    const me = await getPatient(req.user.patientId, req.headers.authorization);
    if (!me.ok || ![me.body.hidabId, ...me.body.aliases].includes(appt.patientId))
      return res.status(403).json({ error: "Forbidden" });
  }

  const done = await prisma.$transaction(async (tx) => {
    const { count } = await tx.appointment.updateMany({
      where: { id, status: "BOOKED" },
      data: { status: "CANCELLED" },
    });
    if (count === 0) return false;
    await tx.slot.update({ where: { id: appt.slotId }, data: { isBooked: false } });
    return true;
  });
  if (!done) return res.status(409).json({ error: "Already cancelled" });
  res.json({ id, status: "CANCELLED" });
});

// Staff daily agenda: ?clinicId=1&date=2027-01-10
m2.get("/agenda", requireAuth("STAFF"), async (req, res) => {
  const range = dayRange(req.query.date);
  const clinicId = Number(req.query.clinicId);
  if (!range || !clinicId) return res.status(400).json({ error: "clinicId and date required" });
  const rows = await prisma.appointment.findMany({
    where: { status: "BOOKED", slot: { startsAt: range, doctor: { clinicId } } },
    include: slotInfo,
    orderBy: { slot: { startsAt: "asc" } },
  });
  const agenda = await Promise.all(
    rows.map(async (a) => {
      const p = await getPatient(a.patientId, req.headers.authorization);
      return { ...a, patient: p.ok ? p.body : null };
    }),
  );
  res.json(agenda);
});
