import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { errorText } from "../api/client";
import { field, primary } from "../components/ui";
import Logo from "../components/Logo";
import { Link, Navigate } from "react-router-dom";

export default function Login() {
  const { role, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (role) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-center bg-primary px-8 py-10 text-white md:px-16">
        <h1 className="text-3xl font-extrabold md:text-5xl">
          One patient, one record, three clinics.
        </h1>
        <p className="mt-4 text-secondary">
          Sétif centre, El Eulma and Aïn Oulmene.
        </p>
      </section>
      <section className="grid place-items-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <Logo className="mb-8 h-20" />
          <h2 className="mb-6 text-2xl font-bold text-primary">Log in</h2>
          <label className="mb-4 block text-sm font-medium">
            Email
            <input
              type="email"
              required
              autoComplete="username"
              className={`${field} mt-1`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="mb-6 block text-sm font-medium">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              className={`${field} mt-1`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className={`${primary} w-full`} disabled={busy}>
            {busy ? "Logging in…" : "Log in"}
          </button>
          {error && (
            <p role="alert" className="mt-4 text-sm text-error">
              {error}
            </p>
          )}
          <p className="mt-6 text-center text-sm text-muted">
            Don't have an account yet?{" "}
            <Link
              to="/register"
              className="font-bold text-primary hover:text-accent"
            >
              Create an account
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
