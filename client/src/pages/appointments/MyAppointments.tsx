import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  XCircle,
  MapPin,
  Stethoscope,
  Plus,
  ArrowLeft,
} from "lucide-react";
import { api, errorText } from "../../api/client";
import { Empty, primary } from "../../components/ui";
import BookAppointment from "./BookAppointment";

type Appointment = {
  id: number;
  status: string;
  slot?: {
    startsAt: string;
    doctor?: {
      name?: string;
      clinic?: {
        name?: string;
      };
    };
  };
};

export default function MyAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showBooking, setShowBooking] = useState(false);

  async function loadAppointments() {
    try {
      setError("");

      const response = await api.get("/appointments/mine");

      setAppointments(
        Array.isArray(response.data) ?
          response.data
        : (response.data.appointments ?? []),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function cancelAppointment(id: number) {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      await api.patch(`/appointments/${id}/cancel`);
      await loadAppointments();
    } catch (e) {
      setError(errorText(e));
    }
  }

  function formatDate(value?: string) {
    if (!value) return "Date not available";

    return new Date(value).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Africa/Algiers",
    });
  }

  function formatTime(value?: string) {
    if (!value) return "Time not available";

    return new Date(value).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Algiers",
    });
  }

  // Show the booking component when the button is clicked
  if (showBooking) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <button
          onClick={() => setShowBooking(false)}
          className="mb-5 flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-primary transition hover:bg-gray-100"
        >
          <ArrowLeft size={16} />
          Back to My Appointments
        </button>

        <BookAppointment />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* Page heading and booking button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">My Appointments</h1>

          <p className="mt-1 text-sm text-muted">
            View and manage your upcoming appointments.
          </p>
        </div>

        <button
          onClick={() => setShowBooking(true)}
          className={`${primary} flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-semibold shadow-sm transition hover:opacity-90`}
        >
          <Plus size={18} />
          Book Appointment
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Appointments list */}
      {loading ?
        <p className="text-muted">Loading appointments...</p>
      : appointments.length === 0 ?
        <Empty text="You don't have any appointments yet." />
      : <div className="space-y-4">
          {appointments.map((appointment) => {
            const slot = appointment.slot;
            const doctor = slot?.doctor;

            return (
              <div
                key={appointment.id}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold text-primary">
                    Appointment
                  </span>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold">
                    {appointment.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <p className="flex items-center gap-2 text-sm">
                    <Stethoscope size={18} className="text-primary" />

                    <span>Doctor: {doctor?.name ?? "Not available"}</span>
                  </p>

                  <p className="flex items-center gap-2 text-sm">
                    <MapPin size={18} className="text-primary" />

                    <span>
                      Clinic: {doctor?.clinic?.name ?? "Not available"}
                    </span>
                  </p>

                  <p className="flex items-center gap-2 text-sm">
                    <CalendarDays size={18} className="text-primary" />

                    <span>Date: {formatDate(slot?.startsAt)}</span>
                  </p>

                  <p className="flex items-center gap-2 text-sm">
                    <Clock size={18} className="text-primary" />

                    <span>Time: {formatTime(slot?.startsAt)}</span>
                  </p>
                </div>

                {appointment.status === "BOOKED" && (
                  <div className="mt-5">
                    <button
                      className={`${primary} bg-red-600 hover:bg-red-700`}
                      onClick={() => cancelAppointment(appointment.id)}
                    >
                      <XCircle size={16} />
                      Cancel appointment
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      }
    </div>
  );
}
