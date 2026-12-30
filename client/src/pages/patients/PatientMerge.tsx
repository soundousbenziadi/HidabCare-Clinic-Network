import { useState, type SubmitEvent } from "react";
import { api, errorText } from "../../api/client";
import { field, primary } from "../../components/ui";

type Patient = { hidabId: string; firstName: string; lastName: string };

const idFormat = /^HC-\d{6,}$/;

export default function PatientMerge() {
  const [keepId, setKeepId] = useState("");
  const [duplicateId, setDuplicateId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [merging, setMerging] = useState(false);

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const keep = keepId.trim().toUpperCase();
    const duplicate = duplicateId.trim().toUpperCase();

    if (!idFormat.test(keep) || !idFormat.test(duplicate)) {
      setError("Enter both IDs like HC-000001.");
      return;
    }
    if (keep === duplicate) {
      setError("The two IDs must be different.");
      return;
    }
    if (
      !window.confirm(
        `Merge ${duplicate} into ${keep}? This page cannot undo it.`,
      )
    )
      return;

    setMerging(true);
    try {
      const { data } = await api.post<Patient>(`/patients/${keep}/merge`, {
        duplicateId: duplicate,
      });
      setSuccess(
        `Merged ${duplicate} into ${data.hidabId} (${data.lastName} ${data.firstName}).`,
      );
      setKeepId("");
      setDuplicateId("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setMerging(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <h2 className="text-xl font-bold text-primary">Merge patients</h2>

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
      >
        <label className="space-y-1 text-sm font-medium">
          <span>Patient ID to keep</span>
          <input
            required
            placeholder="HC-000001"
            className={field}
            value={keepId}
            onChange={(e) => setKeepId(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Duplicate patient ID</span>
          <input
            required
            placeholder="HC-000002"
            className={field}
            value={duplicateId}
            onChange={(e) => setDuplicateId(e.target.value)}
          />
        </label>
        <button
          className={`${primary} sm:col-span-2 sm:justify-self-start`}
          disabled={merging}
        >
          {merging ? "Merging..." : "Merge patients"}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-secondary p-3 text-sm text-primary"
        >
          {success}
        </p>
      )}
    </div>
  );
}
