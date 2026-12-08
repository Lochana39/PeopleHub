import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileBarChart } from 'lucide-react';
import { departmentApi } from '../api/departmentApi';
import { reportApi } from '../api/reportApi';
import Button from '../components/Button';
import DataTable from '../components/DataTable';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import SegmentedControl from '../components/SegmentedControl';
import SelectInput from '../components/SelectInput';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { currentMonth } from '../utils/dates';
import { applyPatch } from '../utils/urlParams';

const REPORTS = [
  {
    value: 'employee-directory',
    label: 'Employee directory',
    description: 'Everyone in the company with their department, designation and status. Phone numbers and addresses are not included.',
  },
  {
    value: 'department-summary',
    label: 'Departments',
    description: 'Each department with its head and the number of active and inactive employees.',
  },
  {
    value: 'attendance-monthly',
    label: 'Monthly attendance',
    description: 'Recorded, late, half, leave and absent days for each employee in one month.',
  },
  {
    value: 'leave-utilization',
    label: 'Leave utilisation',
    description: 'Allocated, used, pending and available leave days for each active employee and leave type.',
  },
];
const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];
const PAGE_SIZES = [10, 25, 50];

function paramsFor(report, { departmentId, status, month, year }) {
  switch (report) {
    case 'employee-directory':
      return { departmentId, status };
    case 'attendance-monthly':
      return { month, departmentId };
    case 'leave-utilization':
      return { year, departmentId };
    default:
      return {};
  }
}

export default function ReportsPage() {
  const toast = useToast();
  const thisYear = new Date().getFullYear();
  const [searchParams, setSearchParams] = useSearchParams();

  const report = REPORTS.find((item) => item.value === searchParams.get('report')) ?? REPORTS[0];
  const departmentId = searchParams.get('departmentId') ?? '';
  const status = searchParams.get('status') ?? '';
  const requestedMonth = searchParams.get('month') ?? '';
  const month = /^\d{4}-\d{2}$/.test(requestedMonth) ? requestedMonth : currentMonth();
  const requestedYear = Number(searchParams.get('year'));
  const year = requestedYear >= 2000 && requestedYear <= 2100 ? requestedYear : thisYear;

  const params = paramsFor(report.value, { departmentId, status, month, year });

  const table = useAsyncData(
    () => reportApi.json(report.value, params),
    [report.value, departmentId, status, month, year],
  );
  const departments = useAsyncData(() => departmentApi.listAll(), []);

  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [exporting, setExporting] = useState(false);

  function chooseReport(value) {
    setSearchParams({ report: value });
    setSearchText('');
    setPage(0);
  }

  function setFilter(patch) {
    setSearchParams((previous) => applyPatch(previous, patch));
    setPage(0);
  }

  async function exportCsv() {
    setExporting(true);
    try {
      await reportApi.csv(report.value, params, `${table.data?.name ?? report.value}.csv`);
      toast.success('The CSV file was downloaded.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  }

  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const yearOptions = [thisYear - 2, thisYear - 1, thisYear, thisYear + 1].map((value) => ({
    value: String(value),
    label: String(value),
  }));

  // Search only narrows what is shown here. The CSV always holds the whole report.
  const allRows = table.data?.rows ?? [];
  const needle = searchText.trim().toLowerCase();
  const rows = needle
    ? allRows.filter((row) => row.some((cell) => String(cell).toLowerCase().includes(needle)))
    : allRows;
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const safePage = Math.min(page, pageCount - 1);
  const visible = rows.slice(safePage * size, (safePage + 1) * size);

  let body;
  if (table.error && !table.data) {
    body = <ErrorState message={table.error.message} onRetry={table.reload} />;
  } else if (!table.data) {
    body = <TableSkeleton columns={6} />;
  } else if (allRows.length === 0) {
    body = (
      <EmptyState
        icon={FileBarChart}
        title="No data for this report"
        message="Nothing matches these filters. Try a different month, year or department."
      />
    );
  } else if (rows.length === 0) {
    body = <EmptyState icon={FileBarChart} title="No rows match your search" message="Clear the search box to see the whole report." />;
  } else {
    body = <DataTable columns={table.data.columns} rows={visible} dim={table.loading} />;
  }

  const showDepartment = report.value !== 'department-summary';

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Look at the numbers on screen, or download them as a CSV file."
        actions={(
          <Button
            variant="secondary"
            icon={Download}
            loading={exporting}
            disabled={!table.data || allRows.length === 0}
            onClick={exportCsv}
          >
            Export CSV
          </Button>
        )}
      />

      <div className="card">
        <SegmentedControl
          label="Choose a report"
          options={REPORTS}
          value={report.value}
          onChange={chooseReport}
        />
        <p className="report-intro" style={{ marginTop: 12 }}>{report.description}</p>

        <div className="toolbar">
          {report.value === 'attendance-monthly' && (
            <TextInput
              type="month"
              aria-label="Choose a month"
              value={month}
              max={currentMonth()}
              style={{ width: 'auto' }}
              onChange={(event) => {
                if (/^\d{4}-\d{2}$/.test(event.target.value)) setFilter({ month: event.target.value });
              }}
            />
          )}
          {report.value === 'leave-utilization' && (
            <SelectInput
              aria-label="Year"
              options={yearOptions}
              value={String(year)}
              onChange={(event) => setFilter({ year: event.target.value })}
            />
          )}
          {showDepartment && (
            <SelectInput
              aria-label="Filter by department"
              placeholder="All departments"
              options={departmentOptions}
              value={departmentId}
              onChange={(event) => setFilter({ departmentId: event.target.value })}
            />
          )}
          {report.value === 'employee-directory' && (
            <SelectInput
              aria-label="Filter by status"
              placeholder="All statuses"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(event) => setFilter({ status: event.target.value })}
            />
          )}
          <SearchInput
            value={searchText}
            onChange={(value) => {
              setSearchText(value);
              setPage(0);
            }}
            placeholder="Search this report"
            label="Search this report"
          />
        </div>

        {table.data && allRows.length > 0 && (
          <p className="table-note" style={{ marginTop: 0, marginBottom: 12 }}>
            {needle ? `${rows.length} of ${allRows.length}` : allRows.length} row{allRows.length === 1 ? '' : 's'}
          </p>
        )}

        {body}

        {rows.length > 0 && (
          <Pagination
            page={safePage}
            size={size}
            totalElements={rows.length}
            totalPages={pageCount}
            onPageChange={setPage}
            onSizeChange={(next) => {
              setSize(next);
              setPage(0);
            }}
            sizes={PAGE_SIZES}
          />
        )}

        <p className="table-note">
          The search only narrows what you see here: the CSV always contains the whole report.
          Every CSV download is recorded in the audit log.
        </p>
      </div>
    </>
  );
}