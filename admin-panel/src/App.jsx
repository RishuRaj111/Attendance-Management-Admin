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

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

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




    </Routes>
  );
}

export default App;
