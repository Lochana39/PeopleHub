import { useAuth } from '../context/useAuth';
import EmployeeDashboard from './EmployeeDashboard';
import ManagementDashboard from './ManagementDashboard';

/** ADMIN and HR see the company dashboard. Everyone else sees their own. */
export default function DashboardPage() {
  const { user } = useAuth();
  return user.role === 'EMPLOYEE' ? <EmployeeDashboard /> : <ManagementDashboard />;
}