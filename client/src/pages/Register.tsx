import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, errorText } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { field, primary } from "../components/ui";
import Logo from "../components/Logo";
import { UserRound, ShieldCheck, ArrowRight, LockKeyhole } from "lucide-react";

export default function Register() {
  const navigate = useNavigate();
  const { role } = useAuth();

  const [form, setForm] = useState({
    hidabId: "",
    birthDate: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  if (role) return <Navigate to="/" replace />;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const hidabId = form.hidabId.trim().toUpperCase();
    const email = form.email.trim().toLowerCase();

    if (!/^HC-\d{6,}$/.test(hidabId)) {
      setError("Enter a valid HidabCare ID, e.g. HC-000001.");
      return;
    }

    if (form.password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const { data } = await api.post("/auth/register", {
        hidabId,
        birthDate: form.birthDate,
        phone: form.phone.trim(),
        email,
        password: form.password,
      });

      setSuccess(
        `Your account has been created and linked to ${data.hidabId}.`,
      );

      // Give the user a moment to read the confirmation
      setTimeout(() => navigate("/login"), 1800);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      {/* Left side */}
      <section className="hidden flex-col justify-center bg-primary px-10 text-white md:flex md:px-16">
        <div className="mb-8">
          <Logo className="h-20 brightness-0 invert" />
        </div>

        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-accent">
          Welcome to HidabCare
        </p>

        <h1 className="font-heading text-4xl font-extrabold leading-tight">
          Your health records, connected.
        </h1>

        <p className="mt-5 max-w-md leading-relaxed text-secondary">
          Create your personal account and access your laboratory results and
          healthcare services through one connected platform.
        </p>

        <div className="mt-10 space-y-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-accent" size={21} />
            <span className="text-sm text-secondary">
              Your existing patient identity stays connected.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LockKeyhole className="text-accent" size={21} />
            <span className="text-sm text-secondary">
              Your account is protected by your personal password.
            </span>
          </div>
        </div>
      </section>

      {/* Registration form */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-7 md:hidden">
            <Logo className="h-16" />
          </div>

          <div className="mb-7">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
              <UserRound size={23} />
            </div>

            <h2 className="font-heading text-2xl font-bold text-primary">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-muted">
              Already have a HidabCare patient ID? Use it to activate your
              online account.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                HidabCare ID
              </label>

              <input
                name="hidabId"
                required
                placeholder="HC-000001"
                className={field}
                value={form.hidabId}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Date of birth
              </label>

              <input
                name="birthDate"
                type="text"
                required
                placeholder="YYYY-MM-DD"
                pattern="\d{4}-\d{2}-\d{2}"
                className={field}
                value={form.birthDate}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Registered phone number
              </label>

              <input
                name="phone"
                type="tel"
                required
                placeholder="0550000000"
                className={field}
                value={form.phone}
                onChange={handleChange}
              />

              <p className="mt-1 text-xs text-muted">
                Enter the number you provided to the clinic.
              </p>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-muted">
                Account credentials
              </p>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    Email address
                  </label>

                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={field}
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    Password
                  </label>

                  <input
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={field}
                    value={form.password}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold">
                    Confirm password
                  </label>

                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    className={field}
                    value={form.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <button
              className={`${primary} w-full justify-center`}
              disabled={busy}
            >
              {busy ? "Creating account..." : "Create account"}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-error/5 p-3 text-sm text-error"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="mt-4 rounded-lg bg-secondary p-3 text-sm text-primary"
            >
              {success}
            </p>
          )}

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-primary hover:text-accent"
            >
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
