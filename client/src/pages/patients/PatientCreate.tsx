import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { api, errorText } from "../../api/client";
import { field, primary } from "../../components/ui";

type Patient = { hidabId: string; firstName: string; lastName: string };

const emptyForm = { firstName: "", lastName: "", birthDate: "", phone: "" };

export default function PatientCreate() {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (!firstName || !lastName) {
      setError("Enter the first and last name.");
      return;
    }

    // Must be a real date written as YYYY-MM-DD (rejects 1990-02-31)
    const date = new Date(form.birthDate);
    if (
      isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== form.birthDate
    ) {
      setError("Enter the birth date as YYYY-MM-DD, for example 1990-05-10.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post<Patient>("/patients", {
        firstName,
        lastName,
        birthDate: form.birthDate,
        phone: form.phone.trim() || undefined,
      });
      setSuccess(
        `Created ${data.lastName} ${data.firstName} with ID ${data.hidabId}.`,
      );
      setForm(emptyForm);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <h2 className="text-xl font-bold text-primary">Create patient</h2>

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
      >
        <label className="space-y-1 text-sm font-medium">
          <span>First name</span>
          <input
            name="firstName"
            required
            className={field}
            value={form.firstName}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Last name</span>
          <input
            name="lastName"
            required
            className={field}
            value={form.lastName}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Birth date</span>
          <input
            name="birthDate"
            required
            placeholder="YYYY-MM-DD"
            maxLength={10}
            className={field}
            value={form.birthDate}
            onChange={handleChange}
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Phone number</span>
          <input
            name="phone"
            type="tel"
            required
            placeholder="0550000000"
            className={field}
            value={form.phone}
            onChange={handleChange}
          />
        </label>
        <button
          className={`${primary} sm:col-span-2 sm:justify-self-start`}
          disabled={saving}
        >
          {saving ? "Creating..." : "Create patient"}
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
