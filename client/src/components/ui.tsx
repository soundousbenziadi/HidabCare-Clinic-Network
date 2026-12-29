import { Inbox } from "lucide-react";

export const button = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50";
export const primary = `${button} bg-primary text-white hover:bg-success`;
export const field = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm";

export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-muted">
      <Inbox className="mx-auto mb-2" size={28} />
      <p className="text-sm">{text}</p>
    </div>
  );
}

