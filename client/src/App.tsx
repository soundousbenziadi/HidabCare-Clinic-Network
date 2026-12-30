import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import LabQueue from "./pages/lab/LabQueue";
import LabResults from "./pages/lab/LabResults";

// Member 1 (patients): uncomment when your page is ready
import PatientSearch from "./pages/patients/PatientSearch";
import PatientCreate from "./pages/patients/PatientCreate";
import PatientMerge from "./pages/patients/PatientMerge";

// Member 2 (appointments)
// import BookAppointment from "./pages/appointments/BookAppointment";
// import MyAppointments from "./pages/appointments/MyAppointments";
// import DailyAgenda from "./pages/appointments/DailyAgenda";

// "/" sends each role to its first page
function Home() {
  const { role } = useAuth();
  if (!role) return <Navigate to="/login" replace />;
  return (
    <Navigate to={role === "STAFF" ? "/staff/queue" : "/results"} replace />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute role="STAFF" />}>
            <Route element={<Layout />}>
              <Route path="/staff/queue" element={<LabQueue />} />
              <Route path="/staff/results" element={<LabResults isStaff />} />
              {/* Member 1 */}
              <Route path="/staff/patients" element={<PatientSearch />} />
              <Route path="/staff/patients/new" element={<PatientCreate />} />
              <Route path="/staff/patients/merge" element={<PatientMerge />} />
              {/* Member 2 */}
              {/* <Route path="/staff/agenda" element={<DailyAgenda />} /> */}
            </Route>
          </Route>

          <Route element={<ProtectedRoute role="PATIENT" />}>
            <Route element={<Layout />}>
              <Route path="/results" element={<LabResults />} />
              {/* Member 2 */}
              {/* <Route path="/appointments" element={<MyAppointments />} /> */}
              {/* <Route path="/appointments/new" element={<BookAppointment />} /> */}
            </Route>
          </Route>

          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
