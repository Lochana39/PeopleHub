import { Link } from 'react-router-dom';

/** Horizontal bars of active employees per department. Each row opens that department's employees. */
export default function DepartmentBars({ departments }) {
  const max = Math.max(1, ...departments.map((department) => department.employeeCount));

  return (
    <ul className="bar-list">
      {departments.map((department) => (
        <li key={department.departmentId}>
          <Link
            className="bar-row"
            to={`/employees?departmentId=${department.departmentId}&status=ACTIVE`}
            title={`${department.employeeCount} active employees in ${department.departmentName}`}
          >
            <span className="bar-label">{department.departmentName}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(department.employeeCount / max) * 100}%` }} />
            </span>
            <span className="bar-count">{department.employeeCount}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}