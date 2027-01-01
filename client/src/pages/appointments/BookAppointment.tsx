import { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  Clock3,
  MapPin,
  Stethoscope,
} from "lucide-react";

import { api, errorText } from "../../api/client";
import { field, primary } from "../../components/ui";

type Doctor = {
  id: number;
  name: string;
  clinicId: number;
  clinic: { id: number; name: string };
};

type Slot = {
  id: number;
  doctorId: number;
  startsAt: string;
  isBooked: boolean;
};

const localDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const displayTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function BookAppointment() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [clinicId, setClinicId] = useState("");
  const [doctorId, setDoctorId] = useState("");

  const [date, setDate] = useState(localDate(new Date(Date.now() + 86400000)));

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get<Doctor[]>("/doctors")
      .then(({ data }) => {
        setDoctors(data);

        if (data.length) {
          setClinicId(String(data[0].clinicId));
          setDoctorId(String(data[0].id));
        }
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, []);

  const clinics = useMemo(
    () =>
      Array.from(new Map(doctors.map((d) => [d.clinicId, d.clinic])).values()),
    [doctors],
  );

  const clinicDoctors = doctors.filter((d) => String(d.clinicId) === clinicId);

  useEffect(() => {
    if (!clinicId || !doctorId || !date) return;

    setSelectedSlot(null);
    setError("");

    api
      .get<Slot[]>("/slots", {
        params: { clinicId, doctorId, date },
      })
      .then(({ data }) => setSlots(data))
      .catch((e) => setError(errorText(e)));
  }, [clinicId, doctorId, date]);

  const chooseClinic = (value: string) => {
    setClinicId(value);

    const first = doctors.find((d) => String(d.clinicId) === value);

    setDoctorId(first ? String(first.id) : "");
  };

  const book = async () => {
    if (!selectedSlot) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/appointments", {
        slotId: selectedSlot,
      });

      setSuccess("Your appointment has been booked successfully.");
      setSelectedSlot(null);

      const { data } = await api.get<Slot[]>("/slots", {
        params: { clinicId, doctorId, date },
      });

      setSlots(data);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Page heading */}
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-success">
          <CalendarPlus size={17} /> APPOINTMENTS
        </p>

        <h1 className="text-2xl font-extrabold text-primary">
          Book an appointment
        </h1>

        <p className="mt-1 text-sm text-muted">
          Choose a clinic, doctor and a time that works for you.
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* Appointment details */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-2 font-bold text-primary">
          <MapPin size={18} /> Appointment details
        </div>

        {loading ?
          <p className="text-sm text-muted">Loading clinics and doctors...</p>
        : <div className="grid gap-4 sm:grid-cols-2">
            {/* Clinic selection */}
            <label className="space-y-2 text-sm font-semibold">
              Clinic
              <select
                className={field}
                value={clinicId}
                onChange={(e) => chooseClinic(e.target.value)}
              >
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Doctor selection */}
            <label className="space-y-2 text-sm font-semibold">
              Doctor
              <select
                className={field}
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
              >
                {clinicDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Appointment date */}
            <label className="space-y-2 text-sm font-semibold sm:col-span-2">
              Appointment date
              <input
                type="date"
                value={date}
                min={localDate(new Date())}
                onChange={(e) => setDate(e.target.value)}
                className={field}
              />
            </label>
          </div>
        }
      </div>

      {/* Available time slots */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-primary">Available time slots</h2>

            <p className="mt-1 text-xs text-muted">
              Select one available time.
            </p>
          </div>

          <Clock3 className="text-success" size={21} />
        </div>

        {slots.length === 0 ?
          <p className="rounded-xl bg-section p-4 text-sm text-muted">
            No available slots for this date. Please choose another date.
          </p>
        : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {slots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => setSelectedSlot(slot.id)}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selectedSlot === slot.id ?
                    "border-primary bg-primary text-white"
                  : "border-border bg-background text-foreground hover:border-accent hover:bg-secondary"
                }`}
              >
                {displayTime(slot.startsAt)}
              </button>
            ))}
          </div>
        }

        {/* Confirm appointment */}
        <button
          type="button"
          disabled={!selectedSlot || saving}
          onClick={book}
          className={`${primary} mt-6 w-full sm:w-auto`}
        >
          <CalendarPlus size={17} />
          {saving ? "Booking..." : "Confirm appointment"}
        </button>
      </div>

      {/* Information */}
      <div className="flex items-start gap-3 rounded-xl bg-secondary p-4 text-sm text-primary">
        <Stethoscope size={19} className="mt-0.5 shrink-0" />

        <p>
          Please arrive a little before your scheduled appointment. Your
          selected slot will be reserved after confirmation.
        </p>
      </div>
    </section>
  );
}
