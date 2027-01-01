import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Clock,
  User,
  MapPin,
  Stethoscope,
  RefreshCw,
  Building2,
  XCircle,
} from "lucide-react";

import { api, errorText } from "../../api/client";
import { Empty } from "../../components/ui";

type Clinic = {
  id: number;
  name: string;
};

type Doctor = {
  id: number;
  name: string;
  clinicId: number;
  clinic: Clinic;
};

type Appointment = {
  id: number;
  status: string;
  patientId?: string;
  patient?: {
    name?: string;
    fullName?: string;
    firstName?: string;
    lastName?: string;
  } | null;
  slot?: {
    startsAt: string;
    doctor?: {
      name: string;
      clinic?: Clinic;
    };
  };
};

function getLocalDate() {
  const now = new Date();

  const algeriaDate = new Date(
    now.getTime() + now.getTimezoneOffset() * 60000 + 60 * 60000,
  );

  return algeriaDate.toISOString().slice(0, 10);
}

export default function DailyAgenda() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [date, setDate] = useState(getLocalDate());

  const [loadingClinics, setLoadingClinics] = useState(true);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [openedId, setOpenedId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Long press timer
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load clinics and automatically select Central clinic
  useEffect(() => {
    async function loadClinics() {
      try {
        const response = await api.get("/doctors");
        const doctors: Doctor[] = response.data;

        const uniqueClinics = Array.from(
          new Map(
            doctors
              .filter((doctor) => doctor.clinic?.id)
              .map((doctor) => [doctor.clinic.id, doctor.clinic]),
          ).values(),
        );

        setClinics(uniqueClinics);

        // Find Central / Centre / Center clinic
        const centralClinic = uniqueClinics.find((clinic) =>
          /\b(central|centre|center)\b/i.test(clinic.name),
        );

        // Select Central clinic, or the first available clinic
        if (centralClinic) {
          setClinicId(String(centralClinic.id));
        } else if (uniqueClinics.length > 0) {
          setClinicId(String(uniqueClinics[0].id));
        }
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoadingClinics(false);
      }
    }

    void loadClinics();
  }, []);

  async function loadAgenda() {
    if (!clinicId || !date) {
      setAppointments([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");
      setOpenedId(null);

      const response = await api.get("/agenda", {
        params: { clinicId, date },
      });

      const results: Appointment[] =
        Array.isArray(response.data) ? response.data : [];

      results.sort(
        (a, b) =>
          new Date(a.slot?.startsAt ?? 0).getTime() -
          new Date(b.slot?.startsAt ?? 0).getTime(),
      );

      setAppointments(results);
    } catch (e) {
      setError(errorText(e));
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (clinicId && date) {
      void loadAgenda();
    }
  }, [clinicId, date]);

  function formatTime(value?: string) {
    if (!value) return "Time unavailable";

    return new Date(value).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Algiers",
    });
  }

  function patientName(patient?: Appointment["patient"]) {
    if (!patient) return "Patient information unavailable";

    return (
      patient.name ||
      patient.fullName ||
      [patient.firstName, patient.lastName].filter(Boolean).join(" ") ||
      "Patient"
    );
  }

  // Long press functionality
  function handlePressStart(appointmentId: number) {
    clearPressTimer();

    longPressTimer.current = setTimeout(() => {
      setOpenedId(appointmentId);
    }, 600);
  }

  function clearPressTimer() {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  // Double-click functionality
  function handleDoubleClick(appointmentId: number) {
    clearPressTimer();

    setOpenedId((current) =>
      current === appointmentId ? null : appointmentId,
    );
  }

  async function cancelAppointment(appointment: Appointment) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel the appointment for ${patientName(
        appointment.patient,
      )}?`,
    );

    if (!confirmed) return;

    try {
      setCancellingId(appointment.id);
      setError("");
      setSuccess("");

      await api.patch(`/appointments/${appointment.id}/cancel`);

      setAppointments((current) =>
        current.filter((item) => item.id !== appointment.id),
      );

      setOpenedId(null);
      setSuccess("Appointment cancelled successfully.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setCancellingId(null);
    }
  }

  const selectedClinic = clinics.find(
    (clinic) => String(clinic.id) === clinicId,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Staff Agenda</h1>

        <p className="mt-1 text-sm text-muted">
          View and manage appointments by clinic and date.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-4 rounded-xl border border-border bg-card p-5 md:grid-cols-2">
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Building2 size={17} />
            Select clinic location
          </label>

          <select
            value={clinicId}
            onChange={(event) => {
              setClinicId(event.target.value);
              setAppointments([]);
            }}
            disabled={loadingClinics}
            className="w-full rounded-lg border border-border bg-card px-3 py-3 text-sm"
          >
            {loadingClinics && <option value="">Loading clinics...</option>}

            {clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                {clinic.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-primary">
            <CalendarDays size={17} />
            Select appointment date
          </label>

          <input
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setAppointments([]);
            }}
            className="w-full rounded-lg border border-border bg-card px-3 py-3 text-sm"
          />
        </div>

        <button
          type="button"
          onClick={() => void loadAgenda()}
          disabled={!clinicId || !date || loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2"
        >
          <RefreshCw size={17} />
          Refresh appointments
        </button>
      </div>

      {/* Appointment count */}
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <CalendarDays className="text-primary" size={22} />

        <div>
          <p className="font-semibold text-primary">
            {selectedClinic?.name ?? "Loading clinic..."}
          </p>

          <p className="text-sm text-muted">{date}</p>
        </div>

        <span className="ml-auto rounded-full bg-primary px-3 py-1 text-sm text-white">
          {appointments.length}
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {!clinicId && !loadingClinics && <Empty text="No clinic available." />}

      {loading && <p className="text-muted">Loading appointments...</p>}

      {!loading && clinicId && appointments.length === 0 && !error && (
        <Empty text="No appointments found for this clinic and date." />
      )}

      {/* Appointment cards */}
      {!loading && appointments.length > 0 && (
        <div className="space-y-3">
          {appointments.map((appointment) => (
            <div
              key={appointment.id}
              // PC: Double-click
              onDoubleClick={() => handleDoubleClick(appointment.id)}
              // Mobile and touch screens: Long press
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                handlePressStart(appointment.id);
              }}
              onPointerUp={clearPressTimer}
              onPointerCancel={clearPressTimer}
              onPointerLeave={clearPressTimer}
              onContextMenu={(event) => event.preventDefault()}
              className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm select-none cursor-pointer"
            >
              <div className="rounded-lg bg-primary/10 p-3">
                <Clock className="text-primary" size={22} />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-semibold text-primary">
                  {formatTime(appointment.slot?.startsAt)}
                </p>

                <p className="flex items-center gap-2 text-sm text-muted">
                  <User size={15} />
                  {patientName(appointment.patient)}
                </p>

                <p className="flex items-center gap-2 text-sm text-muted">
                  <Stethoscope size={15} />
                  {appointment.slot?.doctor?.name ?? "Doctor unavailable"}
                </p>

                <p className="flex items-center gap-2 text-sm text-muted">
                  <MapPin size={15} />
                  {appointment.slot?.doctor?.clinic?.name ??
                    selectedClinic?.name ??
                    "Clinic unavailable"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold">
                  {appointment.status}
                </span>

                {openedId === appointment.id && (
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onDoubleClick={(event) => event.stopPropagation()}
                    onClick={() => void cancelAppointment(appointment)}
                    disabled={cancellingId !== null}
                    className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <XCircle size={16} />

                    {cancellingId === appointment.id ?
                      "Cancelling..."
                    : "Cancel"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-center text-xs text-muted">
        Double-click or press and hold an appointment to reveal the cancel
        option.
      </p>
    </div>
  );
}
