import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  Search,
  TriangleAlert,
  CheckCircle2,
  XCircle,
  UserRound,
  CalendarDays,
  FileText,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { api, errorText } from "../../api/client";
import { Empty, field, primary, button } from "../../components/ui";

type Queued = {
  id: string;
  issued: string;
  reason: string;
  assignable: boolean;
  raw: {
    requester?: string;
    subject?: {
      name?: string;
      birthDate?: string;
      labPatientId?: string;
    };
    result?: unknown[];
  };
};

type Patient = {
  hidabId: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone?: string;
};

type Verification = {
  patient?: Patient;
  error?: string;
  checking?: boolean;
};

type Filter = "all" | "assignable" | "blocked";

const formatDate = (date?: string) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function LabQueue() {
  const [items, setItems] = useState<Queued[]>([]);
  const [ids, setIds] = useState<Record<string, string>>({});
  const [verification, setVerification] = useState<
    Record<string, Verification>
  >({});

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [assigning, setAssigning] = useState<string | null>(null);

  const [message, setMessage] = useState({
    text: "",
    bad: false,
  });

  // Load queue
  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Queued[]>("/lab/queue");
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch((e) => setMessage({ text: errorText(e), bad: true }));
  }, [load]);

  // Statistics
  const stats = useMemo(
    () => ({
      total: items.length,
      assignable: items.filter((q) => q.assignable).length,
      blocked: items.filter((q) => !q.assignable).length,
    }),
    [items],
  );

  // Search and filtering
  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((q) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "assignable" && q.assignable) ||
        (filter === "blocked" && !q.assignable);

      const matchesSearch =
        !term ||
        q.id.toLowerCase().includes(term) ||
        (q.raw.subject?.name ?? "").toLowerCase().includes(term) ||
        (q.raw.subject?.labPatientId ?? "").toLowerCase().includes(term) ||
        (q.raw.requester ?? "").toLowerCase().includes(term);

      return matchesFilter && matchesSearch;
    });
  }, [items, filter, search]);

  // Import new laboratory reports
  const importNow = async () => {
    setImporting(true);
    setMessage({ text: "", bad: false });

    try {
      const { data } = await api.post("/lab/import");

      setMessage({
        text: `Import completed: ${data.matched} matched and ${data.queued} added to the review queue.`,
        bad: false,
      });

      try {
        await load();
      } catch {
        setMessage({
          text: `Import succeeded (${data.matched} matched, ${data.queued} queued), but the queue could not refresh. Please reload it.`,
          bad: true,
        });
      }
    } catch (e) {
      setMessage({ text: errorText(e), bad: true });
    } finally {
      setImporting(false);
    }
  };

  // Verify patient through M1 before assignment
  const verifyPatient = async (reportId: string) => {
    const hidabId = ids[reportId]?.trim().toUpperCase();

    if (!hidabId) return;

    setVerification((prev) => ({
      ...prev,
      [reportId]: { checking: true },
    }));

    try {
      const { data } = await api.get<Patient>(
        `/patients/${encodeURIComponent(hidabId)}`,
      );

      setVerification((prev) => ({
        ...prev,
        [reportId]: { patient: data },
      }));
    } catch (e) {
      setVerification((prev) => ({
        ...prev,
        [reportId]: {
          error: errorText(e),
        },
      }));
    }
  };

  // Assign only after identity verification
  const assign = async (reportId: string) => {
    const patient = verification[reportId]?.patient;

    if (!patient) return;

    setAssigning(reportId);
    setMessage({ text: "", bad: false });

    try {
      await api.post(`/lab/queue/${reportId}/assign`, {
        hidabId: patient.hidabId,
      });

      setMessage({
        text: `Report ${reportId} was successfully assigned to ${patient.hidabId} (${patient.firstName} ${patient.lastName}).`,
        bad: false,
      });

      setVerification((prev) => {
        const next = { ...prev };
        delete next[reportId];
        return next;
      });

      setIds((prev) => {
        const next = { ...prev };
        delete next[reportId];
        return next;
      });

      try {
        await load();
      } catch {
        setMessage({
          text: `Report ${reportId} was assigned successfully, but the queue could not refresh. Please reload.`,
          bad: true,
        });
      }
    } catch (e) {
      setMessage({ text: errorText(e), bad: true });
    } finally {
      setAssigning(null);
    }
  };

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All reports", count: stats.total },
    {
      value: "assignable",
      label: "Assignable",
      count: stats.assignable,
    },
    {
      value: "blocked",
      label: "Not assignable",
      count: stats.blocked,
    },
  ];

  return (
    <section className="mx-auto w-full max-w-5xl">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-accent">
            <FlaskConical size={17} />
            Laboratory management
          </div>

          <h2 className="font-heading text-2xl font-bold text-primary sm:text-3xl">
            Reports to check
          </h2>

          <p className="mt-2 text-sm text-muted">
            Review unmatched reports and assign them to the correct patients.
          </p>
        </div>

        <button
          className={`${primary} justify-center`}
          disabled={importing}
          onClick={importNow}
        >
          {importing ?
            <RefreshCw size={16} className="animate-spin" />
          : <Download size={16} />}
          {importing ? "Importing..." : "Import from lab"}
        </button>
      </div>

      {/* Feedback */}
      {message.text && (
        <div
          role={message.bad ? "alert" : "status"}
          className={`mb-5 flex items-start gap-2 rounded-xl border p-3 text-sm ${
            message.bad ?
              "border-error/20 bg-error/5 text-error"
            : "border-success/20 bg-success/5 text-success"
          }`}
        >
          {message.bad ?
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
          : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
          {message.text}
        </div>
      )}

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              Total pending
            </span>
            <FileText size={19} className="text-primary" />
          </div>

          <p className="font-heading text-2xl font-bold text-primary tabular-nums">
            {loading ? "—" : stats.total}
          </p>
          <p className="mt-1 text-xs text-muted">Reports awaiting review</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              Ready to assign
            </span>
            <CheckCircle2 size={19} className="text-success" />
          </div>

          <p className="font-heading text-2xl font-bold text-success tabular-nums">
            {loading ? "—" : stats.assignable}
          </p>
          <p className="mt-1 text-xs text-muted">
            Reports with valid converted data
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              Needs attention
            </span>
            <TriangleAlert size={19} className="text-warning" />
          </div>

          <p className="font-heading text-2xl font-bold text-warning tabular-nums">
            {loading ? "—" : stats.blocked}
          </p>
          <p className="mt-1 text-xs text-muted">
            Reports that cannot be assigned
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-5 rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="relative mb-4">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            className={`${field} pl-10`}
            placeholder="Search by patient, report ID or lab ID..."
            aria-label="Search reports"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                filter === f.value ?
                  "bg-primary text-white"
                : "bg-section text-muted hover:bg-secondary hover:text-primary"
              }`}
            >
              {f.label}
              <span className="ml-1.5 opacity-75">{f.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-3" aria-label="Loading reports">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-xl border border-border bg-card p-5"
            >
              <div className="mb-3 h-4 w-40 rounded bg-section" />
              <div className="mb-4 h-3 w-28 rounded bg-section" />
              <div className="h-16 rounded-lg bg-section" />
            </div>
          ))}
        </div>
      )}

      {/* Empty queue */}
      {!loading && items.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-8 text-center sm:p-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 size={26} />
          </div>

          <h3 className="font-heading text-lg font-bold text-primary">
            All caught up!
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            There are no reports waiting for review. Import from the laboratory
            to check for new reports.
          </p>
        </div>
      )}

      {/* No filter results */}
      {!loading && items.length > 0 && filteredItems.length === 0 && (
        <Empty text="No reports match your search or selected filter." />
      )}

      {/* Reports */}
      {!loading && (
        <div className="space-y-4">
          {filteredItems.map((q) => {
            const verified = verification[q.id]?.patient;
            const checking = verification[q.id]?.checking;
            const verificationError = verification[q.id]?.error;

            return (
              <article
                key={q.id}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                {/* Report header */}
                <div className="  p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                        <FileText size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-primary">
                          {q.raw.subject?.name ?? "Unknown patient"}
                        </h3>

                        <p className="mt-1 break-all text-xs text-muted">
                          Report reference: {q.id}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        q.assignable ?
                          "bg-success/10 text-success"
                        : "bg-warning/10 text-warning"
                      }`}
                    >
                      {q.assignable ?
                        <CheckCircle2 size={13} />
                      : <TriangleAlert size={13} />}

                      {q.assignable ? "Ready to assign" : "Cannot assign"}
                    </span>
                  </div>

                  {/* Report metadata */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <CalendarDays
                        size={16}
                        className="mt-0.5 shrink-0 text-muted"
                      />
                      <div>
                        <p className="text-[11px] font-medium text-muted">
                          Report date
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {formatDate(q.issued)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <FlaskConical
                        size={16}
                        className="mt-0.5 shrink-0 text-muted"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted">
                          Laboratory patient ID
                        </p>
                        <p className="break-all text-sm font-medium text-foreground">
                          {q.raw.subject?.labPatientId ?? "Not provided"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 sm:col-span-2">
                      <UserRound
                        size={16}
                        className="mt-0.5 shrink-0 text-muted"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted">
                          Original requester
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {q.raw.requester ?? "Not provided"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Matching reason */}
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/20 bg-warning/5 p-3">
                    <TriangleAlert
                      size={17}
                      className="mt-0.5 shrink-0 text-warning"
                    />
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        Matching issue
                      </p>
                      <p className="mt-1 text-sm text-muted">{q.reason}</p>
                    </div>
                  </div>

                  {/* Assignment disabled */}
                  {!q.assignable && (
                    <p className="mt-3 text-xs leading-relaxed text-muted">
                      This report cannot be assigned because its data could not
                      be converted successfully. It requires technical review.
                    </p>
                  )}

                  {/* Assignment panel */}
                  {q.assignable && (
                    <div className="mt-5 border-t border-border pt-5">
                      <div className="mb-3">
                        <h4 className="flex items-center gap-2 text-sm font-bold text-primary">
                          <ShieldCheck size={17} />
                          Patient verification
                        </h4>

                        <p className="mt-1 text-xs text-muted">
                          Enter the patient's HidabCare ID and verify their
                          identity before assigning this report.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          className={field}
                          aria-label={`HidabCare ID for ${q.id}`}
                          placeholder="Enter HidabCare ID, e.g. HC-000001"
                          value={ids[q.id] ?? ""}
                          disabled={assigning === q.id}
                          onChange={(e) => {
                            setIds((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }));

                            // Changing the ID invalidates previous verification.
                            setVerification((prev) => {
                              const next = { ...prev };
                              delete next[q.id];
                              return next;
                            });
                          }}
                        />

                        <button
                          className={`${button} shrink-0 border border-primary text-primary hover:bg-secondary`}
                          disabled={
                            !ids[q.id]?.trim() || checking || assigning === q.id
                          }
                          onClick={() => verifyPatient(q.id)}
                        >
                          {checking ?
                            <RefreshCw size={15} className="animate-spin" />
                          : <Search size={15} />}
                          Verify patient
                        </button>
                      </div>

                      {/* Verification error */}
                      {verificationError && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg bg-error/5 p-3 text-sm text-error">
                          <XCircle size={17} className="mt-0.5 shrink-0" />
                          <p>{verificationError}</p>
                        </div>
                      )}

                      {/* Verified patient */}
                      {verified && (
                        <div className="mt-4 rounded-xl border border-success/25 bg-success/5 p-4">
                          <div className="mb-3 flex items-center gap-2 text-success">
                            <CheckCircle2 size={18} />
                            <span className="text-sm font-bold">
                              Patient successfully verified
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <p className="text-[11px] text-muted">
                                Patient name
                              </p>
                              <p className="text-sm font-bold text-foreground">
                                {verified.firstName} {verified.lastName}
                              </p>
                            </div>

                            <div>
                              <p className="text-[11px] text-muted">
                                HidabCare ID
                              </p>
                              <p className="text-sm font-bold text-foreground">
                                {verified.hidabId}
                              </p>
                            </div>

                            <div>
                              <p className="text-[11px] text-muted">
                                Date of birth
                              </p>
                              <p className="text-sm font-medium text-foreground">
                                {formatDate(verified.birthDate)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 border-t border-success/20 pt-3">
                            <p className="mb-3 text-xs leading-relaxed text-muted">
                              Confirm that the patient information matches the
                              original laboratory report before proceeding.
                            </p>

                            <button
                              className={`${primary} w-full justify-center sm:w-auto`}
                              disabled={assigning === q.id}
                              onClick={() => assign(q.id)}
                            >
                              {assigning === q.id ?
                                <RefreshCw size={16} className="animate-spin" />
                              : <CheckCircle2 size={16} />}
                              {assigning === q.id ?
                                "Assigning..."
                              : "Confirm and assign report"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {!loading && items.length > 0 && (
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted">
            Showing {filteredItems.length} of {items.length} reports
          </p>

          <button
            className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-accent"
            onClick={() =>
              load().catch((e) => setMessage({ text: errorText(e), bad: true }))
            }
            disabled={loading}
          >
            <RefreshCw size={14} />
            Refresh queue
          </button>
        </div>
      )}
    </section>
  );
}
