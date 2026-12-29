const UNITS = {
  "2345-7": { from: ["mmol/L"], to: "g/L", factor: 5.55 },
  "2160-0": { from: ["umol/L", "µmol/L"], to: "mg/L", factor: 8.84 },
  "718-7": { from: ["g/dL"], to: "g/dL", factor: 1 },
};
const STATUS = { "validé": "final" };

function toIsoDate(text) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text || "");
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

function convertReport(raw) {
  const status = STATUS[raw.status];
  if (!status) throw new Error(`Unknown status: ${raw.status}`);
  if (!Array.isArray(raw.result) || !raw.result.length) throw new Error("No results");
  const results = raw.result.map((r) => {
    const rule = UNITS[r.code];
    if (!rule || !rule.from.includes(r.unit) || typeof r.value !== "number")
      throw new Error(`Cannot convert ${r.display || r.code} (${r.unit})`);
    return { code: r.code, name: r.display, unit: rule.to,
             value: Math.round((r.value / rule.factor) * 100) / 100 };
  });
  return { status, results };
}
export { convertReport, toIsoDate };
