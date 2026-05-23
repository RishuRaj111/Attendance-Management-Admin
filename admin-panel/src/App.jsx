import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdminLayout from "./layout/AdminLayout";
import ProtectedRoute from "./auth/ProtectedRoute";
import PresentToday from "./pages/PresentToday";
import Employees from "./pages/Employees";
import EmployeeProfile from "./pages/EmployeeProfile";
import EmployeeAttendance from "./pages/EmployeeAttendance";
import CreateEmployee from "./pages/CreateEmployee";
import UnitMonthlyAttendance from "./pages/UnitMonthlyAttendance";
import UnitManagement from "./pages/UnitManagement";
import LeaveManagement from "./pages/hrms/LeaveManagement";
import SalaryStructure from "./pages/hrms/SalaryStructure";
import Payroll from "./pages/hrms/Payroll";
import Payslips from "./pages/hrms/Payslips";
import LeavePolicyOverrides from "./pages/hrms/LeavePolicyOverrides";

import SupervisorRoute from "./components/SupervisorRoute";
import SupervisorDashboard from "./pages/supervisor/Dashboard";
import SupervisorEmployees from "./pages/supervisor/Employees";
import SupervisorApplyLeave from "./pages/supervisor/ApplyLeave";
import SupervisorLeaveHistory from "./pages/supervisor/LeaveHistory";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      {/* ADMIN ROUTES */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <Dashboard />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendance/present"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <PresentToday />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employees"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <Employees />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employees/:id"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <EmployeeProfile />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employees/:id/attendance"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <EmployeeAttendance />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/employees/create"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <CreateEmployee />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/unit-attendance"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <UnitMonthlyAttendance />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/units"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <UnitManagement />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/leaves"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <LeaveManagement />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/salary-structure"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <SalaryStructure />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/leave-policy"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <LeavePolicyOverrides />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/payroll"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <Payroll />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/payslips"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <Payslips />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      {/* SUPERVISOR ROUTES */}
      <Route element={<SupervisorRoute />}>
        <Route path="/supervisor/dashboard" element={<AdminLayout><SupervisorDashboard /></AdminLayout>} />
        <Route path="/supervisor/employees" element={<AdminLayout><SupervisorEmployees /></AdminLayout>} />
        <Route path="/supervisor/apply-leave" element={<AdminLayout><SupervisorApplyLeave /></AdminLayout>} />
        <Route path="/supervisor/leave-history" element={<AdminLayout><SupervisorLeaveHistory /></AdminLayout>} />
      </Route>

    </Routes>
  );
}

export default App;
