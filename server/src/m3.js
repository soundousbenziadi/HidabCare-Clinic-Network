// M3 Lab results. M1 and M2 are used only through their APIs.
import { Router } from "express";
import { readFileSync } from "node:fs";
import pg from "pg";
import { requireAuth } from "./auth.js";
import { convertReport, toIsoDate } from "./m3convert.js";

export const m3 = Router();
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const schema = readFileSync(new URL("./m3.sql", import.meta.url), "utf8");
const LAB_URL = process.env.LAB_URL || "http://localhost:4000";
const SOURCE = "BIOLAB";

async function api(path, auth, body) {
  const res = await fetch(
    `http://localhost:${process.env.PORT || 3000}${path}`,
    {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json", authorization: auth },
      body: body && JSON.stringify(body),
    },
  );
  if (res.status === 404) return null;
  if (!res.ok)
    throw Object.assign(new Error(`${path} answered ${res.status}`), {
      api: true,
    });
  return res.json();
}

const findLink = async (localId, auth) =>
  (
    await api(
      `/patients?${new URLSearchParams({ source: SOURCE, local_id: localId })}`,
      auth,
    )
  )[0]?.hidabId;
const saveLink = (hidabId, localId, auth) =>
  api(`/patients/${hidabId}/identifiers`, auth, {
    source: SOURCE,
    local_id: localId,
  });
const plain = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

async function match(raw, auth) {
  let data = null;
  try {
    data = { ...convertReport(raw), requester: raw.requester };
    const { labPatientId, name, birthDate } = raw.subject ?? {};
    const iso = toIsoDate(birthDate);
    if (!labPatientId || !name || !iso)
      throw new Error("Missing or invalid patient data");

    let hidabId = await findLink(labPatientId, auth);
    const isNew = !hidabId;
    if (isNew) {
      const found = (
        await api(
          `/patients?${new URLSearchParams({ name, birthDate: iso })}`,
          auth,
        )
      )
        // The search is partial, so keep exact full names only
        .filter((p) => plain(`${p.lastName} ${p.firstName}`) === plain(name));
      if (found.length !== 1) throw new Error(`${found.length} patients match`);
      hidabId = found[0].hidabId;
    }

    // "Dr K. Saadi - Clinique El Eulma"
    const [doctorName, clinicName = ""] = String(raw.requester).split(" - ");
    const doctors = (await api("/doctors", auth)).filter(
      (d) =>
        plain(d.name) === plain(doctorName) &&
        plain(d.clinic.name) === plain(clinicName.replace(/^Clinique /, "")),
    );
    if (doctors.length !== 1) throw new Error("Unknown doctor or clinic");

    if (isNew) await saveLink(hidabId, labPatientId, auth);
    return {
      data,
      hidabId,
      doctorId: doctors[0].id,
      clinicId: doctors[0].clinicId,
    };
  } catch (e) {
    if (e.api) throw e; // a server problem is not a matching problem
    return { data, reason: e.message };
  }
}

// Creates the lab schema on first use
m3.use(async (req, res, next) => {
  await db.query(schema);
  next();
});

m3.post("/import", requireAuth("STAFF"), async (req, res) => {
  const since = req.body?.since || "2026-01-01";
  const response = await fetch(
    `${LAB_URL}/lab/reports?since=${encodeURIComponent(since)}`,
  ).catch(() => null);
  if (!response?.ok) return res.status(502).json({ error: "Lab unavailable" });
  const count = { matched: 0, queued: 0 };
  for (const raw of await response.json()) {
    if (
      (await db.query("SELECT 1 FROM lab.reports WHERE id=$1", [raw.id]))
        .rowCount
    )
      continue;
    const r = await match(raw, req.headers.authorization);
    const state = r.reason ? "queued" : "matched";
    await db.query(
      `INSERT INTO lab.reports (id,state,hidab_id,doctor_id,clinic_id,issued,reason,data,raw)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [
        raw.id,
        state,
        r.hidabId,
        r.doctorId,
        r.clinicId,
        raw.issued,
        r.reason,
        r.data,
        raw,
      ],
    );
    count[state]++;
  }
  res.json(count);
});

m3.get("/results", requireAuth(), async (req, res) => {
  // A patient only ever sees their own results
  const wanted =
    req.user.role === "STAFF" ? req.query.patientId : req.user.patientId;
  if (!wanted) return res.status(400).json({ error: "patientId required" });
  const patient = await api(
    `/patients/${encodeURIComponent(wanted)}`,
    req.headers.authorization,
  );
  if (!patient) return res.status(404).json({ error: "Patient not found" });
  const { rows } = await db.query(
    "SELECT id, issued, data FROM lab.reports WHERE state='matched' AND hidab_id = ANY($1) ORDER BY issued DESC",
    [[patient.hidabId, ...patient.aliases]],
  );
  res.json(rows);
});

m3.get("/queue", requireAuth("STAFF"), async (req, res) => {
  const { rows } = await db.query(
    "SELECT id, issued, reason, raw, data, data IS NOT NULL AS assignable FROM lab.reports WHERE state='queued' ORDER BY issued",
  );
  res.json(rows);
});

m3.post("/queue/:id/assign", requireAuth("STAFF"), async (req, res) => {
  const auth = req.headers.authorization;
  const patient = await api(
    `/patients/${encodeURIComponent(req.body?.hidabId ?? "")}`,
    auth,
  );
  const { rows } = await db.query(
    "SELECT raw FROM lab.reports WHERE id=$1 AND state='queued' AND data IS NOT NULL",
    [req.params.id],
  );
  if (!patient?.hidabId || !rows.length)
    return res.status(409).json({ error: "Cannot assign this report" });
  const localId = rows[0].raw.subject?.labPatientId;
  if (localId) {
    const linked = await findLink(localId, auth);
    if (linked && linked !== patient.hidabId)
      return res
        .status(409)
        .json({ error: `Lab ID already linked to ${linked}` });
    if (!linked) await saveLink(patient.hidabId, localId, auth);
  }
  await db.query(
    "UPDATE lab.reports SET state='matched', hidab_id=$2, reason=NULL WHERE id=$1",
    [req.params.id, patient.hidabId],
  );
  res.json({ ok: true });
});
