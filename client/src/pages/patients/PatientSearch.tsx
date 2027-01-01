import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { api, errorText } from "../../api/client";
import { Empty, field, primary } from "../../components/ui";
import { Link } from "react-router-dom";
import { UserPlus, GitMerge, FileText, Link2 } from "lucide-react";

type Patient = {
  hidabId: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string | null;
  identifiers: { source: string; local_id: string }[];
  aliases: string[]; // old IDs merged into this patient
};

const emptyFilters = { name: "", birthDate: "", source: "", localId: "" };

// Records an ID another system (such as the 4th clinic) uses for this patient
function LinkId({
  hidabId,
  onLinked,
}: {
  hidabId: string;
  onLinked: (source: string, localId: string) => void;
}) {
  const [source, setSource] = useState("");
  const [localId, setLocalId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    const from = source.trim().toUpperCase();
    const id = localId.trim();
    if (!from || !id) return setError("Enter both the system and the ID.");

    setSaving(true);
    try {
      await api.post(`/patients/${hidabId}/identifiers`, {
        source: from,
        local_id: id,
      });
      onLinked(from, id);
      setSource("");
      setLocalId("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 flex flex-col gap-2 sm:flex-row"
    >
      <input
        required
        aria-label="Source system"
        placeholder="System, e.g. BBA"
        className={field}
        value={source}
        onChange={(e) => setSource(e.target.value)}
      />
      <input
        required
        aria-label="ID in that system"
        placeholder="ID in that system, e.g. 12345678"
        className={field}
        value={localId}
        onChange={(e) => setLocalId(e.target.value)}
      />
      <button className={`${primary} shrink-0`} disabled={saving}>
        {saving ? "Linking..." : "Link ID"}
      </button>
      {error && (
        <p role="alert" className="self-center text-sm text-error">
          {error}
        </p>
      )}
    </form>
  );
}

export default function PatientSearch() {
  const [filters, setFilters] = useState(emptyFilters);
  const [patients, setPatients] = useState<Patient[] | null>(null); // null = nothing to show yet
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setPatients(null);

    const name = filters.name.trim();
    const birthDate = filters.birthDate.trim();

    const source = filters.source.trim().toUpperCase();
    const localId = filters.localId.trim();

    if (!source !== !localId) {
      setError("Enter both the other system and its ID.");
      return;
    }
    if (!name && !birthDate && !source) {
      setError("Enter a name, a birth date or another system's ID.");
      return;
    }
    // If filled in, it must be a real date written as YYYY-MM-DD
    if (birthDate) {
      const date = new Date(birthDate);
      if (
        isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== birthDate
      ) {
        setError("Enter the birth date as YYYY-MM-DD, for example 1990-05-10.");
        return;
      }
    }

    setLoading(true);
    try {
      // Empty values are sent as undefined, so axios leaves them out
      const { data } = await api.get<Patient[]>("/patients", {
        params: {
          name: name || undefined,
          birthDate: birthDate || undefined,
          source: source || undefined,
          local_id: localId || undefined,
        },
      });
      setPatients(data);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      {/* Page heading and actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-primary">Patient management</h2>
          <p className="mt-1 text-sm text-muted">
            Search, register and manage patient identities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/staff/patients/new"
            className={`${primary} flex items-center gap-2`}
          >
            <UserPlus size={16} />
            New patient
          </Link>

          <Link
            to="/staff/patients/merge"
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-primary transition hover:bg-secondary"
          >
            <GitMerge size={16} />
            Merge records
          </Link>
        </div>
      </div>

      {/* Existing search form */}

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
      >
        <label className="space-y-1 text-sm font-medium">
          <span>Name</span>
          <input
            name="name"
            className={field}
            value={filters.name}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Birth date</span>
          <input
            name="birthDate"
            placeholder="YYYY-MM-DD"
            maxLength={10}
            className={field}
            value={filters.birthDate}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Other system</span>
          <input
            name="source"
            placeholder="BIOLAB"
            className={field}
            value={filters.source}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>ID in that system</span>
          <input
            name="localId"
            placeholder="BLH-2291"
            className={field}
            value={filters.localId}
            onChange={handleChange}
          />
        </label>
        <button
          className={`${primary} sm:col-span-2 sm:justify-self-start`}
          disabled={loading}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      {patients?.length === 0 && (
        <Empty text="No patients found. Check the spelling or birth date." />
      )}

      {patients && patients.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card px-5">
          {patients.map((p) => (
            <li key={p.hidabId} className="py-3">
              <p className="font-semibold">
                {p.lastName} {p.firstName}
              </p>
              <p className="text-sm text-muted">
                {p.hidabId}, born {p.birthDate}
                {p.phone && `, phone ${p.phone}`}
              </p>
              {p.identifiers.length > 0 && (
                <p className="text-sm text-muted">
                  Other IDs:{" "}
                  {p.identifiers
                    .map((i) => `${i.source} ${i.local_id}`)
                    .join(", ")}
                </p>
              )}
              {p.aliases.length > 0 && (
                <p className="text-sm text-muted">
                  Merged IDs: {p.aliases.join(", ")}
                </p>
              )}
              <Link
                to={`/staff/results?patientId=${p.hidabId}`}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-accent"
              >
                <FileText size={15} />
                View results
              </Link>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold text-primary">
                  <Link2 size={15} className="mr-1.5 inline" />
                  Link another ID
                </summary>
                <LinkId
                  hidabId={p.hidabId}
                  onLinked={(source, local_id) =>
                    setPatients(
                      (list) =>
                        list?.map((x) =>
                          x.hidabId === p.hidabId ?
                            {
                              ...x,
                              identifiers: [
                                ...x.identifiers,
                                { source, local_id },
                              ],
                            }
                          : x,
                        ) ?? null,
                    )
                  }
                />
              </details>
            </li>
          ))}
        </ul>
      )}

      {patients?.length === 50 && (
        <p className="text-sm text-muted">
          Showing the first 50 results. Add more details to narrow the search.
        </p>
      )}
    </div>
  );
}
