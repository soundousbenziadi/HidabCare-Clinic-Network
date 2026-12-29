import { Navigate, Outlet } from "react-router-dom";
import { useAuth, type Role } from "./AuthContext";

export default function ProtectedRoute({ role }: { role: Role }) {
  const auth = useAuth();
  if (!auth.role) return <Navigate to="/login" replace />;
  return auth.role === role ? <Outlet /> : <Navigate to="/" replace />;
}
