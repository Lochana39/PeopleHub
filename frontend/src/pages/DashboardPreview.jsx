import { useOutletContext } from 'react-router-dom';
import { Users, UserCheck, Building2, CalendarClock, Plus, BarChart3 } from 'lucide-react';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';

export default function DashboardPreview() {
  const { role } = useOutletContext();

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{role === 'EMPLOYEE' ? 'My Dashboard' : `${role} Dashboard`}</h1>
          <p className="page-subtitle">Layout preview. Live data is connected in Phase 5.</p>
        </div>
        {role !== 'EMPLOYEE' && <Button icon={Plus}>Add Employee</Button>}
      </div>

      <div className="stat-grid">
        <StatCard label="Total employees" icon={Users} />
        <StatCard label="Present today" icon={UserCheck} />
        <StatCard label="Departments" icon={Building2} />
        <StatCard label="Pending leave requests" icon={CalendarClock} />
      </div>

      <div className="card">
        <EmptyState
          icon={BarChart3}
          title="No data yet"
          message="Attendance and department charts will appear here once the backend is connected."
        />
      </div>
    </>
  );
}