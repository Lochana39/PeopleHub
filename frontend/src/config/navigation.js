import {
  LayoutDashboard, Users, Building2, CalendarCheck, CalendarDays,
  Settings2, FileBarChart, Settings, User, Clock, FilePlus2, Wallet, KeyRound,
} from 'lucide-react';

const dashboard = { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard };

// Everyone is an employee too, so ADMIN and HR can also check in and apply for leave.
const myAttendance = { label: 'My Attendance', path: '/my/attendance', icon: Clock };
const myLeave = { label: 'My Leave', path: '/my/leaves', icon: CalendarDays };

export const NAV_BY_ROLE = {
  ADMIN: [
    dashboard,
    { label: 'Employees', path: '/employees', icon: Users },
    { label: 'Departments', path: '/departments', icon: Building2 },
    { label: 'Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Leave Requests', path: '/leaves', icon: CalendarDays },
    { label: 'Leave Types', path: '/leave-types', icon: Settings2 },
    { label: 'Reports', path: '/reports', icon: FileBarChart },
    { label: 'Settings', path: '/settings', icon: Settings },
    myAttendance,
    myLeave,
  ],
  HR: [
    dashboard,
    { label: 'Employees', path: '/employees', icon: Users },
    { label: 'Departments', path: '/departments', icon: Building2 },
    { label: 'Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Leave Approvals', path: '/leaves', icon: CalendarDays },
    { label: 'Reports', path: '/reports', icon: FileBarChart },
    myAttendance,
    myLeave,
  ],
  EMPLOYEE: [
    dashboard,
    { label: 'My Profile', path: '/my/profile', icon: User },
    myAttendance,
    myLeave,
    { label: 'Apply for Leave', path: '/my/leaves/new', icon: FilePlus2 },
    { label: 'Leave Balance', path: '/my/balance', icon: Wallet },
    { label: 'Change Password', path: '/change-password', icon: KeyRound },
  ],
};

// While a temporary password is still active, only this page is available.
export const FORCED_PASSWORD_NAV = [
  { label: 'Change Password', path: '/change-password', icon: KeyRound },
];