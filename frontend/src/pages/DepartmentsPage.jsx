import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Pencil, Plus, Save, Trash2, Users } from 'lucide-react';
import { departmentApi } from '../api/departmentApi';
import { employeeApi } from '../api/employeeApi';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import SelectInput from '../components/SelectInput';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

function DepartmentFormModal({ department, onClose, onSaved }) {
  const isEdit = Boolean(department);
  const toast = useToast();

  const [name, setName] = useState(department?.name ?? '');
  const [description, setDescription] = useState(department?.description ?? '');
  const [headId, setHeadId] = useState(department?.headEmployeeId ? String(department.headEmployeeId) : '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // A head must be an active employee of this department.
  const members = useAsyncData(
    () => (isEdit
      ? employeeApi.list({ departmentId: department.id, status: 'ACTIVE', size: 100, sortBy: 'firstName' })
      : Promise.resolve(null)),
    [],
  );
  const headOptions = (members.data?.content ?? []).map((e) => ({
    value: String(e.id),
    label: `${e.fullName} (${e.employeeCode})`,
  }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    if (!name.trim()) found.name = 'Department name is required';
    else if (name.trim().length > 100) found.name = 'Department name must be at most 100 characters';
    if (description.trim().length > 255) found.description = 'Description must be at most 255 characters';
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const body = { name: name.trim(), description: description.trim() || null };
      if (isEdit) {
        body.headEmployeeId = headId ? Number(headId) : null;
        await departmentApi.update(department.id, body);
      } else {
        await departmentApi.create(body);
      }
      toast.success(isEdit ? 'Department updated.' : 'Department created.');
      onSaved();
    } catch (error) {
      if (error.code === 'DUPLICATE_RESOURCE') {
        setErrors({ name: error.message });
      } else {
        if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
        setServerError(error.message);
      }
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? 'Edit department' : 'Add department'}
      dismissible={!submitting}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="department-form" icon={Save} loading={submitting}>
            {isEdit ? 'Save changes' : 'Create department'}
          </Button>
        </>
      }
    >
      <form id="department-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <FormField id="departmentName" label="Name" required error={errors.name}>
          <TextInput
            id="departmentName"
            value={name}
            invalid={Boolean(errors.name)}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        <FormField id="departmentDescription" label="Description" error={errors.description}>
          <textarea
            id="departmentDescription"
            className="input textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>

        {isEdit ? (
          <FormField
            id="departmentHead"
            label="Department head"
            hint={members.loading ? 'Loading employees...' : 'Only active employees of this department can be the head.'}
            error={members.error?.message}
          >
            <SelectInput
              id="departmentHead"
              placeholder="No head"
              options={headOptions}
              value={headId}
              disabled={members.loading}
              onChange={(event) => setHeadId(event.target.value)}
            />
          </FormField>
        ) : (
          <p className="form-hint">A department head can be chosen after the department has employees.</p>
        )}
      </form>
    </Modal>
  );
}

export default function DepartmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = user.role === 'ADMIN';

  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const departments = useAsyncData(
    () => departmentApi.list({ search, page, size, sortBy: 'name' }),
    [search, page, size],
  );

  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  const result = departments.data;
  const rows = result?.content ?? [];

  async function confirmDelete() {
    setRemoving(true);
    try {
      await departmentApi.remove(deleting.id);
      toast.success(`${deleting.name} was deleted.`);
      if (page > 0 && rows.length === 1) setPage(page - 1);
      else departments.reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRemoving(false);
      setDeleting(null);
    }
  }

  function handleSaved() {
    setEditing(undefined);
    departments.reload();
  }

  let body;
  if (departments.error && !result) {
    body = <ErrorState message={departments.error.message} onRetry={departments.reload} />;
  } else if (departments.loading && !result) {
    body = <TableSkeleton columns={4} />;
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        icon={Building2}
        title={search ? 'No departments match your search' : 'No departments yet'}
        message={search ? 'Try a different name.' : 'Create the first department to organise employees.'}
      />
    );
  } else {
    body = (
      <div className={`table-wrap ${departments.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Department</th>
              <th className="hide-sm">Head</th>
              <th>Employees</th>
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((department) => (
              <tr key={department.id}>
                <td>
                  <div className="cell-title">{department.name}</div>
                  {department.description && <div className="cell-sub">{department.description}</div>}
                </td>
                <td className="hide-sm">{department.headEmployeeName ?? '—'}</td>
                <td>{department.employeeCount}</td>
                <td className="actions-cell">
                  <div className="row-actions">
                    <Link
                      className="icon-btn"
                      to={`/employees?departmentId=${department.id}`}
                      title="View employees"
                      aria-label={`View employees of ${department.name}`}
                    >
                      <Users size={18} />
                    </Link>
                    {canManage && (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit"
                          aria-label={`Edit ${department.name}`}
                          onClick={() => setEditing(department)}
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Delete"
                          aria-label={`Delete ${department.name}`}
                          onClick={() => setDeleting(department)}
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle={canManage ? 'Create departments, choose their heads and see who works where.' : 'See the departments and who works in each.'}
        actions={canManage && (
          <Button icon={Plus} onClick={() => setEditing(null)}>Add department</Button>
        )}
      />

      <div className="card">
        <div className="toolbar">
          <SearchInput
            value={searchText}
            onChange={(value) => {
              setSearchText(value);
              setPage(0);
            }}
            placeholder="Search departments"
            label="Search departments"
          />
        </div>

        {body}

        {result && rows.length > 0 && (
          <Pagination
            page={result.page}
            size={result.size}
            totalElements={result.totalElements}
            totalPages={result.totalPages}
            onPageChange={setPage}
            onSizeChange={(next) => {
              setSize(next);
              setPage(0);
            }}
          />
        )}
      </div>

      {editing !== undefined && (
        <DepartmentFormModal
          key={editing?.id ?? 'new'}
          department={editing}
          onClose={() => setEditing(undefined)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete department?"
        message={`Delete "${deleting?.name}"? This cannot be undone. A department that still has employees cannot be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        loading={removing}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}