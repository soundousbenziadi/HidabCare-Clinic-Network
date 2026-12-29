import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Search, Stethoscope } from "lucide-react";
import { api, errorText } from "../../api/client";
import { Empty, field, primary } from "../../components/ui";

type Result = { code: string; name: string; value: number; unit: string };
type Report = {
  id: string;
  issued: string;
  data: { requester?: string; results: Result[] };
};

export default function LabResults({ isStaff = false }: { isStaff?: boolean }) {
  const [patientId, setPatientId] = useState("");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (id?: string) => {
    setError("");
    try {
      const r = await api.get<Report[]>(`/lab/results`, {
        params: id ? { patientId: id } : {},
      });
      setReports(r.data);
    } catch (e) {
      setReports(null);
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    if (!isStaff) load();
  }, [isStaff, load]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    load(patientId.trim());
  };

  return (
    <section>
      <h2 className="mb-3 text-xl font-bold text-primary">
        {isStaff ? "Patient results" : "My results"}
      </h2>
      {isStaff && (
        <form onSubmit={search} className="mb-4 flex gap-2">
          <input
            aria-label="HidabCare ID"
            className={field}
            placeholder="HidabCare ID, e.g. HC-000001"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          />
          <button className={primary} disabled={!patientId.trim()}>
            <Search size={16} /> Search
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mb-3 text-sm text-error">
          {error}
        </p>
      )}
      {reports?.length === 0 && <Empty text="No lab results yet." />}
      {reports?.map((r) => (
        <article
          key={r.id}
          className="mb-4 overflow-hidden rounded-xl border border-border bg-card"
        >
          <header className="flex flex-wrap justify-between gap-2 bg-secondary px-5 py-3">
            <h3 className="font-bold text-primary">
              {new Date(r.issued).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </h3>
            <span className="flex items-center gap-1.5 text-sm">
              <Stethoscope size={15} /> {r.data.requester}
            </span>
          </header>
          <dl className="px-5">
            {r.data.results.map((x) => (
              <div
                key={x.code}
                className="flex items-baseline gap-3 border-b border-border py-3 last:border-0"
              >
                <dt className="text-sm">{x.name}</dt>
                <span className="flex-1 border-b border-dotted border-muted/40" />
                <dd className="font-heading text-lg font-bold text-primary tabular-nums">
                  {x.value}{" "}
                  <span className="text-xs font-medium text-muted">
                    {x.unit}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </section>
  );
}
