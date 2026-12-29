// The only door from other modules into M1: HTTP calls, never M1's tables.
import jwt from "jsonwebtoken";

const base = () => `http://localhost:${process.env.PORT || 3000}`;

async function call(path, options) {
  const r = await fetch(base() + path, options);
  return { ok: r.ok, status: r.status, body: await r.json() };
}

export const getPatient = (hidabId, authorization) =>
  call(`/patients/${encodeURIComponent(hidabId)}`, { headers: { authorization } });

// Sign-up happens before login, so the server uses a short-lived internal token
export function createPatient(data) {
  const token = jwt.sign({ sub: "auth-service", role: "STAFF" }, process.env.JWT_SECRET, { expiresIn: "1m" });
  return call("/patients", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
}
