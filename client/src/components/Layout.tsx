import { NavLink, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import Logo from "./Logo";

const links = {
  STAFF: [
    { to: "/staff/queue", label: "To check" },
    { to: "/staff/results", label: "Patient results" },
    // Member 1: { to: "/staff/patients", label: "Patients" },
    // Member 2: { to: "/staff/agenda", label: "Daily agenda" },
  ],
  PATIENT: [
    { to: "/results", label: "My results" },
    // Member 2: { to: "/appointments", label: "My appointments" },
  ],
};

export default function Layout() {
  const { role, logout } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Logo />
          <nav className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {role &&
              links[role].map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${isActive ? "bg-primary text-white" : "text-muted hover:bg-section"}`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
          </nav>
          <button
            onClick={logout}
            className="ml-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-section"
          >
            <LogOut size={16} /> Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
