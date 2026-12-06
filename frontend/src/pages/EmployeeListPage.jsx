import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Plus, UserCheck, UserX, Users, X,
} from 'lucide-react';
import { departmentApi } from '../api/departmentApi';
import { employeeApi } from '../api/employeeApi';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import SelectInput from '../components/SelectInput';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatDate } from '../utils/format';

const PAGE_SIZES = [10, 20, 50];
const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];

// Adds or removes address-bar values. Empty values are removed.
function applyPatch(previous, patch) {
  const next = new URLSearchParams(previous);
  Object.entries(patch).forEach(([key, value]) => {
    const empty = value === '' || value === null || value === undefined;
    if (empty || (key === 'page' && Number(value) === 0)) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  });
  return next;
}

function SortHeader({ label, field, sortBy, direction, onSort, className = '' }) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : direction === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <th className={className} aria-sort={ariaSort}>
      <button type="button" className="sort-btn" onClick={() => onSort(field)}>
        {label}
        <Icon size={14} />
      </button>
    </th>
  );
}

export default function EmployeeListPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Everything the user chose lives in the address bar.
  const urlSearch = searchParams.get('search') ?? '';
  const departmentId = searchParams.get('departmentId') ?? '';
  const status = searchParams.get('status') ?? '';
  const page = Math.max(0, Number(searchParams.get('page')) || 0);
  const requestedSize = Number(searchParams.get('size'));
  const size = PAGE_SIZES.includes(requestedSize) ? requestedSize : 10;
  const sortBy = searchParams.get('sortBy') ?? 'firstName';
  const direction = searchParams.get('direction') === 'desc' ? 'desc' : 'asc';

  const [searchText, setSearchText] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchText);

  // Copy the typed text into the address bar once the user stops typing.
  useEffect(() => {
    if (debouncedSearch === searchText && debouncedSearch !== urlSearch) {
      setSearchParams((previous) => applyPatch(previous, { search: debouncedSearch, page: 0 }), {
        replace: true,
      });
    }
  }, [debouncedSearch, searchText, urlSearch, setSearchParams]);

  const employees = useAsyncData(
    () => employeeApi.list({ search: urlSearch, departmentId, status, page, size, sortBy, direction }),
    [urlSearch, departmentId, status, page, size, sortBy, direction],
  );
  const departments = useAsyncData(() => departmentApi.listAll(), []);

  const [target, setTarget] = useState(null); // { employee, nextStatus }
  const [changing, setChanging] = useState(false);

  function setFilter(patch) {
    setSearchParams((previous) => applyPatch(previous, { ...patch, page: 0 }));
  }

  function handleSort(field) {
    const nextDirection = sortBy === field && direction === 'asc' ? 'desc' : 'asc';
    setFilter({ sortBy: field, direction: nextDirection });
  }

  function clearFilters() {
    setSearchText('');
    setSearchParams({});
  }

  async function confirmStatusChange() {
    setChanging(true);
    try {
      await employeeApi.changeStatus(target.employee.id, target.nextStatus);
      toast.success(
        `${target.employee.fullName} is now ${target.nextStatus === 'ACTIVE' ? 'active' : 'inactive'}.`,
      );
      employees.reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setChanging(false);
      setTarget(null);
    }
  }

  const result = employees.data;
  const rows = result?.content ?? [];
  const hasFilters = Boolean(urlSearch || searchText || departmentId || status);
  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const deactivating = target?.nextStatus === 'INACTIVE';

  let body;
  if (employees.error && !result) {
    body = <ErrorState message={employees.error.message} onRetry={employees.reload} />;
  } else if (employees.loading && !result) {
    body = <TableSkeleton columns={5} />;
  } else if (rows.length === 0) {
    body = (
      <>
        <EmptyState
          icon={Users}
          title={hasFilters ? 'No employees match your filters' : 'No employees yet'}
          message={hasFilters ? 'Try a different search or clear the filters.' : 'Add the first employee to get started.'}
        />
        <p style={{ textAlign: 'center' }}>
          {hasFilters ? (
            <Button variant="secondary" icon={X} onClick={clearFilters}>Clear filters</Button>
          ) : (
            <Link className="btn btn-primary" to="/employees/new"><Plus size={18} />Add employee</Link>
          )}
        </p>
      </>
    );
  } else {
    body = (
      <div className={`table-wrap ${employees.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <SortHeader label="Employee" field="firstName" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th>Department</th>
              <th className="hide-md">Designation</th>
              <SortHeader label="Joining date" field="joiningDate" className="hide-sm" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <SortHeader label="Status" field="status" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((employee) => {
              const active = employee.status === 'ACTIVE';
              return (
                <tr key={employee.id}>
                  <td>
                    <div className="cell-person">
                      <Avatar name={employee.fullName} seed={employee.id} />
                      <div>
                        <div className="cell-title">{employee.fullName}</div>
                        <div className="cell-sub">{employee.employeeCode} · {employee.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{employee.departmentName}</td>
                  <td className="hide-md">{employee.designationTitle}</td>
                  <td className="hide-sm">{formatDate(employee.joiningDate)}</td>
                  <td><StatusBadge status={employee.status} /></td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <Link className="icon-btn" to={`/employees/${employee.id}`} title="View" aria-label={`View ${employee.fullName}`}>
                        <Eye size={18} />
                      </Link>
                      <Link className="icon-btn" to={`/employees/${employee.id}/edit`} title="Edit" aria-label={`Edit ${employee.fullName}`}>
                        <Pencil size={18} />
                      </Link>
                      <button
                        type="button"
                        className="icon-btn"
                        title={active ? 'Deactivate' : 'Activate'}
                        aria-label={`${active ? 'Deactivate' : 'Activate'} ${employee.fullName}`}
                        onClick={() => setTarget({ employee, nextStatus: active ? 'INACTIVE' : 'ACTIVE' })}
                      >
                        {active ? <UserX size={18} /> : <UserCheck size={18} />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Search, filter and manage everyone in the company."
        actions={<Link className="btn btn-primary" to="/employees/new"><Plus size={18} />Add employee</Link>}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput
            value={searchText}
            onChange={setSearchText}
            placeholder="Search by name, code or email"
            label="Search employees"
          />
          <SelectInput
            aria-label="Filter by department"
            placeholder="All departments"
            options={departmentOptions}
            value={departmentId}
            onChange={(event) => setFilter({ departmentId: event.target.value })}
          />
          <SelectInput
            aria-label="Filter by status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => setFilter({ status: event.target.value })}
          />
          {hasFilters && (
            <Button variant="secondary" icon={X} onClick={clearFilters}>Clear</Button>
          )}
        </div>

        {body}

        {result && rows.length > 0 && (
          <Pagination
            page={result.page}
            size={result.size}
            totalElements={result.totalElements}
            totalPages={result.totalPages}
            onPageChange={(next) => setSearchParams((previous) => applyPatch(previous, { page: next }))}
            onSizeChange={(next) => setFilter({ size: next })}
            sizes={PAGE_SIZES}
          />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(target)}
        title={deactivating ? 'Deactivate employee?' : 'Activate employee?'}
        message={
          deactivating
            ? `${target?.employee.fullName} will no longer be able to sign in. Their attendance and leave history are kept.`
            : `${target?.employee.fullName} will be able to sign in again.`
        }
        confirmLabel={deactivating ? 'Deactivate' : 'Activate'}
        variant={deactivating ? 'danger' : 'primary'}
        loading={changing}
        onConfirm={confirmStatusChange}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}