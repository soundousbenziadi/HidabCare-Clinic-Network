import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Search,
  Stethoscope,
  FlaskConical,
  CalendarDays,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { api, errorText } from "../../api/client";
import { Empty, field, primary } from "../../components/ui";

type Result = {
  code: string;
  name: string;
  value: number;
  unit: string;
};

type Report = {
  id: string;
  issued: string;
  data: {
    status?: string;
    requester?: string;
    results: Result[];
  };
};

type Patient = {
  hidabId: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string | null;
  identifiers: { source: string; local_id: string }[];
  aliases: string[];
};

// The logged-in patient's HidabCare ID is inside the login token
const ownId = (): string | null => {
  try {
    const part = localStorage.getItem("token")!.split(".")[1];
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")))
      .patientId;
  } catch {
    return null;
  }
};

const ageFrom = (birthDate: string) => {
  const [y, m, d] = birthDate.split("-").map(Number);
  const now = new Date();
  const hadBirthday =
    now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (hadBirthday ? 0 : 1);
};

// Group values by test, oldest first, keeping tests measured at least twice
const historyOf = (reports: Report[]) => {
  const tests = new Map<
    string,
    { name: string; points: (Result & { date: string; report: string })[] }
  >();
  [...reports].reverse().forEach((report) =>
    report.data.results.forEach((x) => {
      const test = tests.get(x.code) ?? { name: x.name, points: [] };
      test.points.push({ ...x, date: report.issued, report: report.id });
      tests.set(x.code, test);
    }),
  );
  return [...tests].filter(([, test]) => test.points.length > 1);
};

const formatDate = (date: string) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Unknown date";

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export default function LabResults({ isStaff = false }: { isStaff?: boolean }) {
  // Set by the "View results" button on the Patients page
  const linkedId = useSearchParams()[0].get("patientId");
  const [query, setQuery] = useState(linkedId ?? "");
  const [patient, setPatient] = useState<Patient | null>(null);
  const [candidates, setCandidates] = useState<Patient[] | null>(null);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async (id?: string) => {
    setError("");
    setLoading(true);
    setReports(null);
    setPatient(null);
    setCandidates(null);

    // The card is extra information: results still load if this fails
    const who = id ?? ownId();
    if (who)
      api
        .get<Patient>(`/patients/${encodeURIComponent(who)}`)
        .then((res) => setPatient(res.data))
        .catch(() => setPatient(null));

    try {
      const r = await api.get<Report[]>("/lab/results", {
        params: id ? { patientId: id } : {},
      });

      setReports(r.data);

      // Open the latest report automatically.
      setExpandedId(r.data[0]?.id ?? null);
    } catch (e) {
      setReports(null);
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isStaff) load();
    else if (linkedId) load(linkedId);
  }, [isStaff, linkedId, load]);

  const search = async (e: FormEvent) => {
    e.preventDefault();
    const text = query.trim();
    if (/^HC-\d{6,}$/i.test(text)) return load(text.toUpperCase());

    setError("");
    setReports(null);
    setPatient(null);
    setCandidates(null);
    setLoading(true);
    try {
      const { data } = await api.get<Patient[]>("/patients", {
        params: { name: text },
      });
      setCandidates(data);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const toggleReport = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  const latestDate = reports?.[0]?.issued;

  return (
    <section className="mx-auto w-full max-w-5xl">
      {/* Page heading */}
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-accent">
          <FlaskConical size={17} />
          Healthcare records
        </div>

        <h2 className="text-2xl font-bold text-primary sm:text-3xl">
          {isStaff ? "Patient results" : "My results"}
        </h2>

        <p className="mt-2 text-sm text-muted">
          {isStaff ?
            "View and manage a patient's laboratory reports."
          : "View your laboratory reports and keep track of your results."}
        </p>
      </div>

      {/* Staff search */}
      {isStaff && (
        <form
          onSubmit={search}
          className="mb-6 flex flex-col gap-2 rounded-xl border border-border bg-card p-4 sm:flex-row"
        >
          <input
            aria-label="Patient name or HidabCare ID"
            className={field}
            placeholder="Name or HidabCare ID, e.g. HC-000001"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <button
            className={`${primary} shrink-0 justify-center`}
            disabled={!query.trim() || loading}
          >
            <Search size={16} />
            Search patient
          </button>
        </form>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-error/20 bg-error/5 p-4 text-sm text-error"
        >
          {error}
        </div>
      )}

      {/* Name search results */}
      {candidates?.length === 0 && (
        <Empty text="No patient found with that name." />
      )}
      {!!candidates?.length && (
        <ul className="mb-6 divide-y divide-border rounded-xl border border-border bg-card">
          {candidates.map((p) => (
            <li key={p.hidabId}>
              <button
                type="button"
                onClick={() => load(p.hidabId)}
                className="w-full p-4 text-left hover:bg-section"
              >
                <span className="block text-sm font-semibold">
                  {p.lastName} {p.firstName}
                </span>
                <span className="block text-xs text-muted">
                  {p.hidabId}, born {formatDate(p.birthDate)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Patient card */}
      {patient && (
        <div className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5">
          <h3 className="font-heading text-lg font-bold text-primary">
            {patient.lastName} {patient.firstName}
          </h3>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["HidabCare ID", patient.hidabId],
              [
                "Birth date",
                `${formatDate(patient.birthDate)} (${ageFrom(patient.birthDate)} years)`,
              ],
              ["Phone", patient.phone || "Not recorded"],
              ...(isStaff ?
                [
                  [
                    "Other system IDs",
                    patient.identifiers
                      .map((i) => `${i.source} ${i.local_id}`)
                      .join(", ") || "None",
                  ],
                  ["Merged IDs", patient.aliases.join(", ") || "None"],
                ]
              : []),
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="break-words text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-accent" />
          Loading laboratory reports...
        </div>
      )}

      {/* Empty state */}
      {!loading && reports?.length === 0 && (
        <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
            <FlaskConical size={25} />
          </div>

          <h3 className="font-heading text-lg font-bold text-primary">
            No laboratory reports yet
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            {isStaff ?
              "No matched reports for this patient. Check Reports to check for ones still waiting."
            : "Your laboratory reports will appear here once they have been received and verified by the clinic."
            }
          </p>
        </div>
      )}

      {/* Reports */}
      {!loading && reports && reports.length > 0 && (
        <>
          {/* Overview */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <FileText size={21} />
              </div>

              <div>
                <p className="text-xs font-medium text-muted">Total reports</p>
                <p className="font-heading text-xl font-bold text-primary tabular-nums">
                  {reports.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <CalendarDays size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Latest report</p>
                <p className="truncate font-heading text-sm font-bold text-primary">
                  {latestDate ? formatDate(latestDate) : "Not available"}
                </p>
              </div>
            </div>
          </div>

          {/* Same test across several reports */}
          {historyOf(reports).length > 0 && (
            <div className="mb-6">
              <h3 className="mb-3 font-heading text-lg font-bold text-primary">
                Test history
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {historyOf(reports).map(([code, test]) => (
                  <div
                    key={code}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <h4 className="mb-2 text-sm font-bold">{test.name}</h4>
                    <ul className="space-y-1 text-sm">
                      {test.points.map((point) => (
                        <li
                          key={point.report}
                          className="flex justify-between gap-2"
                        >
                          <span className="text-muted">
                            {formatDate(point.date)}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {point.value} {point.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* History heading */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-heading text-lg font-bold text-primary">
                Results history
              </h3>
              <p className="mt-1 text-xs text-muted">
                {isStaff ? "This patient's" : "Your"} laboratory reports, from
                newest to oldest.
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
              {reports.length} {reports.length === 1 ? "report" : "reports"}
            </span>
          </div>

          {/* Report cards */}
          <div className="space-y-4">
            {reports.map((r, index) => {
              const isExpanded = expandedId === r.id;

              return (
                <article
                  key={r.id}
                  className="overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-sm"
                >
                  {/* Report header */}
                  <button
                    type="button"
                    onClick={() => toggleReport(r.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full flex-col gap-3 p-4 text-left sm:p-5"
                  >
                    <div className="flex w-full items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                          <FileText size={21} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-heading font-bold text-primary">
                              Laboratory report
                            </h4>

                            {index === 0 && (
                              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-primary">
                                LATEST
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-muted">
                            Reference: {r.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="hidden items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success sm:flex">
                          <CheckCircle2 size={13} />
                          {r.data.status === "final" ?
                            "Final"
                          : (r.data.status ?? "Matched")}
                        </span>

                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-section text-primary">
                          {isExpanded ?
                            <ChevronUp size={18} />
                          : <ChevronDown size={18} />}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={15} />
                        {formatDate(r.issued)}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <FlaskConical size={15} />
                        BioLab Hodna
                      </span>
                    </div>

                    <span className="flex items-center gap-1.5 text-xs text-accent sm:hidden">
                      <CheckCircle2 size={13} />
                      {r.data.status === "final" ?
                        "Final report"
                      : (r.data.status ?? "Matched")}
                    </span>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-border">
                      {/* Report information */}
                      <div className="grid grid-cols-1 gap-4 bg-section/50 p-4 sm:grid-cols-2 sm:p-5">
                        <div>
                          <p className="mb-1 text-xs font-medium text-muted">
                            Requested by
                          </p>
                          <p className="flex items-start gap-2 text-sm font-semibold text-foreground">
                            <Stethoscope
                              size={16}
                              className="mt-0.5 shrink-0 text-primary"
                            />
                            {r.data.requester || "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="mb-1 text-xs font-medium text-muted">
                            Laboratory
                          </p>
                          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Building2
                              size={16}
                              className="shrink-0 text-primary"
                            />
                            BioLab Hodna
                          </p>
                        </div>

                        <div>
                          <p className="mb-1 text-xs font-medium text-muted">
                            Report reference
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {r.id}
                          </p>
                        </div>

                        <div>
                          <p className="mb-1 text-xs font-medium text-muted">
                            Report date
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {formatDate(r.issued)}
                          </p>
                        </div>
                      </div>

                      {/* Test results */}
                      <div className="p-4 sm:p-5">
                        <div className="mb-4 flex items-center justify-between gap-2">
                          <h5 className="font-heading font-bold text-primary">
                            Test results
                          </h5>

                          <span className="text-xs text-muted">
                            {r.data.results.length} parameters
                          </span>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-border">
                          {r.data.results.map((x, i) => (
                            <div
                              key={`${x.code}-${i}`}
                              className={`flex items-center justify-between gap-3 px-3 py-4 sm:px-4 ${
                                i !== r.data.results.length - 1 ?
                                  "border-b border-border"
                                : ""
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-foreground">
                                  {x.name}
                                </p>
                                <p className="mt-0.5 text-xs text-muted">
                                  Code: {x.code}
                                </p>
                              </div>

                              <div className="shrink-0 text-right">
                                <p className="font-heading text-lg font-bold text-primary tabular-nums">
                                  {x.value}
                                </p>
                                <p className="text-xs font-medium text-muted">
                                  {x.unit}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <p className="mt-4 text-xs leading-relaxed text-muted">
                          These values are provided by the laboratory. Please
                          consult your healthcare professional for
                          interpretation of your results.
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
