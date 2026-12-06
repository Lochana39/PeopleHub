import { useOutletContext } from 'react-router-dom';
import { firstNameOf } from '../utils/text';

export default function DashboardPreview() {
  const { user } = useOutletContext();

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {firstNameOf(user.fullName)}</h1>
          <p className="page-subtitle">
            You are signed in. The live dashboard with attendance and leave numbers is built in a later group.
          </p>
        </div>
      </div>

      <div className="card">
        <dl className="details-list">
          <dt>Name</dt>
          <dd>{user.fullName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Employee code</dt>
          <dd>{user.employeeCode}</dd>
          <dt>Role</dt>
          <dd>{user.role}</dd>
        </dl>
      </div>
    </>
  );
}