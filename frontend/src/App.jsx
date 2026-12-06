import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './layouts/AppShell';
import ApplyLeavePage from './pages/ApplyLeavePage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPreview from './pages/DashboardPreview';
import DepartmentsPage from './pages/DepartmentsPage';
import EmployeeDetailsPage from './pages/EmployeeDetailsPage';
import EmployeeFormPage from './pages/EmployeeFormPage';
import EmployeeListPage from './pages/EmployeeListPage';
import ForbiddenPage from './pages/ForbiddenPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LeaveBalancePage from './pages/LeaveBalancePage';
import LoginPage from './pages/LoginPage';
import MyAttendancePage from './pages/MyAttendancePage';
import MyLeavesPage from './pages/MyLeavesPage';
import MyProfilePage from './pages/MyProfilePage';
import NotFoundPage from './pages/NotFoundPage';
import PlaceholderPage from './pages/PlaceholderPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProtectedRoute from './routes/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/403" element={<ForbiddenPage />} />

      {/* Pages for any signed-in user */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPreview />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />

          {/* My own work: every role is also an employee */}
          <Route path="/my" element={<Navigate to="/my/profile" replace />} />
          <Route path="/my/profile" element={<MyProfilePage />} />
          <Route path="/my/attendance" element={<MyAttendancePage />} />
          <Route path="/my/leaves" element={<MyLeavesPage />} />
          <Route path="/my/leaves/new" element={<ApplyLeavePage />} />
          <Route path="/my/balance" element={<LeaveBalancePage />} />

          {/* ADMIN and HR only */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'HR']} />}>
            <Route path="/employees" element={<EmployeeListPage />} />
            <Route path="/employees/new" element={<EmployeeFormPage />} />
            <Route path="/employees/:id" element={<EmployeeDetailsPage />} />
            <Route path="/employees/:id/edit" element={<EmployeeFormPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/attendance/*" element={<PlaceholderPage />} />
            <Route path="/leaves/*" element={<PlaceholderPage />} />
            <Route path="/reports/*" element={<PlaceholderPage />} />
          </Route>

          {/* ADMIN only */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/leave-types" element={<PlaceholderPage />} />
            <Route path="/settings" element={<PlaceholderPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}