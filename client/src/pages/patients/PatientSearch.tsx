import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { api, errorText } from "../../api/client";
import { Empty, field, primary } from "../../components/ui";
import { Link } from "react-router-dom";
import { UserPlus, GitMerge, Search } from "lucide-react";

type Patient = {
  hidabId: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string | null;
  identifiers: { source: string; local_id: string }[];
  aliases: string[]; // old IDs merged into this patient
};

const emptyFilters = { name: "", birthDate: "" };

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

    if (!name && !birthDate) {
      setError("Enter a name or birth date.");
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
