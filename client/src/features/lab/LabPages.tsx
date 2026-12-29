import { useEffect, useState } from "react";
import axios from "axios";

const HOST = "http://localhost:3000";
const API = `${HOST}/lab`;

// Sends the login token with every request of this module
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
type Report = {
  id: string;
  issued: string;
  data: {
    results: { code: string; name: string; value: number; unit: string }[];
  };
};
type Queued = {
  id: string;
  reason: string;
  assignable: boolean;
  raw: { subject?: { name?: string } };
};

export function LabResults({ isStaff = false }: { isStaff?: boolean }) {
  const [patientId, setPatientId] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [message, setMessage] = useState("");

  const load = () =>
    axios
      .get<Report[]>(`${API}/results`, { params: isStaff ? { patientId } : {} })
      .then((r) => {
        setReports(r.data);
        setMessage(r.data.length ? "" : "No results");
      })
      .catch(() => {
        setReports([]);
        setMessage("Could not load results");
      });

  useEffect(() => {
    if (!isStaff) load();
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Lab results</h1>
      {isStaff && (
        <div className="mb-4 flex gap-2">
          <input
            className="rounded border px-2"
            placeholder="HidabCare ID"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          />
          <button
            className="rounded bg-blue-600 px-3 py-1 text-white"
            onClick={load}
          >
            Search
          </button>
        </div>
      )}
      <p>{message}</p>
      {reports.map((r) => (
        <div key={r.id} className="mb-3 rounded border p-3">
          <h2 className="font-semibold">
            {new Date(r.issued).toLocaleDateString("en-GB")}
          </h2>
          {r.data.results.map((x) => (
            <div key={x.code} className="flex justify-between">
              <span>{x.name}</span>
              <span>
                {x.value} {x.unit}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function StaffQueue() {
  const [items, setItems] = useState<Queued[]>([]);
  const [ids, setIds] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const load = () =>
    axios
      .get<Queued[]>(`${API}/queue`)
      .then((r) => setItems(r.data))
      .catch(() => setMessage("Could not load the queue"));
  const run = (request: Promise<unknown>) =>
    request.then(load).catch(() => setMessage("Action failed"));
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Staff queue</h1>
      <button
        className="mb-4 rounded bg-blue-600 px-3 py-1 text-white"
        onClick={() => run(axios.post(`${API}/import`))}
      >
        Import from lab
      </button>
      <p className="text-red-600">{message}</p>
      {items.map((q) => (
        <div key={q.id} className="mb-3 rounded border p-3">
          <p className="font-semibold">
            {q.id}: {q.raw.subject?.name}
          </p>
          <p className="text-sm">{q.reason}</p>
          {q.assignable && (
            <div className="mt-2 flex gap-2">
              <input
                className="rounded border px-2"
                placeholder="HidabCare ID"
                onChange={(e) => setIds({ ...ids, [q.id]: e.target.value })}
              />
              <button
                className="rounded border px-3"
                onClick={() =>
                  run(
                    axios.post(`${API}/queue/${q.id}/assign`, {
                      hidabId: ids[q.id],
                    }),
                  )
                }
              >
                Assign
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// TEMPORARY test page: remove once the team has a real login screen
export default function LabDemo() {
  const [role, setRole] = useState("");
  const login = async (user: string) => {
    const r = await axios.post(`${HOST}/auth/login`, {
      email: `${user}@hidabcare.test`,
      password: "Demo1234!",
    });
    localStorage.setItem("token", r.data.token);
    setRole(r.data.role);
  };
  return (
    <div>
      <div className="flex justify-center gap-2 p-4">
        <button
          className="rounded border px-3 py-1"
          onClick={() => login("staff")}
        >
          Log in as staff
        </button>
        <button
          className="rounded border px-3 py-1"
          onClick={() => login("amina")}
        >
          Log in as Amina
        </button>
      </div>
      {role === "STAFF" && (
        <>
          <StaffQueue />
          <LabResults isStaff />
        </>
      )}
      {role === "PATIENT" && <LabResults />}
    </div>
  );
}
