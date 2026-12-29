import { useCallback, useEffect, useState } from "react";
import { Download, TriangleAlert } from "lucide-react";
import { api, errorText } from "../../api/client";
import { button, Empty, field, primary } from "../../components/ui";

type Queued = { id: string; reason: string; assignable: boolean; raw: { subject?: { name?: string; birthDate?: string } } };

export default function LabQueue() {
  const [items, setItems] = useState<Queued[]>([]);
  const [ids, setIds] = useState<Record<string, string>>({});
  const [message, setMessage] = useState({ text: "", bad: false });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => setItems((await api.get<Queued[]>(`/lab/queue`)).data), []);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      const text = await action();
      await load();
      setMessage({ text, bad: false });
    } catch (e) {
      setMessage({ text: errorText(e), bad: true });
    }
    setBusy(false);
  };

  useEffect(() => { load().catch((e) => setMessage({ text: errorText(e), bad: true })); }, [load]);

  const importNow = () => run(async () => {
    const { data } = await api.post(`/lab/import`);
    return `Imported: ${data.matched} matched, ${data.queued} to check.`;
  });
  const assign = (id: string) => run(async () => {
    await api.post(`/lab/queue/${id}/assign`, { hidabId: ids[id].trim() });
    return `${id} assigned.`;
  });

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-primary">To check ({items.length})</h2>
        <button className={primary} disabled={busy} onClick={importNow}><Download size={16} /> Import from lab</button>
      </div>
      <p role="status" className={`mb-3 text-sm ${message.bad ? "text-error" : "text-success"}`}>{message.text}</p>
      {!items.length && <Empty text="Nothing to check. Import from the lab to get new reports." />}
      {items.map((q) => (
        <article key={q.id} className="mb-3 rounded-xl border border-border border-l-4 border-l-warning bg-card p-4">
          <h3 className="font-bold">{q.raw.subject?.name ?? "Unknown patient"}</h3>
          <p className="text-xs text-muted">{q.id}, born {q.raw.subject?.birthDate ?? "(date missing)"}</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm"><TriangleAlert size={15} className="text-warning" /> {q.reason}</p>
          {q.assignable && (
            <div className="mt-3 flex gap-2">
              <input aria-label={`HidabCare ID for ${q.id}`} className={field} placeholder="HidabCare ID" value={ids[q.id] ?? ""} onChange={(e) => setIds({ ...ids, [q.id]: e.target.value })} />
              <button className={`${button} border border-primary text-primary hover:bg-secondary`} disabled={busy || !ids[q.id]?.trim()} onClick={() => assign(q.id)}>Assign</button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

