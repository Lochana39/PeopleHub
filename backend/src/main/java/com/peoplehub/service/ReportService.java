package com.peoplehub.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.util.stream.Collectors;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.AttendanceMonthlyReport;
import com.peoplehub.dto.AttendanceSummaryRow;
import com.peoplehub.dto.ReportTable;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.LeaveBalance;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.EmployeeSpecifications;
import com.peoplehub.repository.LeaveBalanceRepository;
import com.peoplehub.repository.LeaveTypeRepository;
import com.peoplehub.util.CsvWriter;

@Service
public class ReportService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final LeaveTypeRepository leaveTypeRepository;
    private final LeaveBalanceRepository balanceRepository;
    private final AttendanceService attendanceService;
    private final AttendancePolicy policy;
    private final AuditService auditService;

    public ReportService(EmployeeRepository employeeRepository,
                         DepartmentRepository departmentRepository,
                         LeaveTypeRepository leaveTypeRepository,
                         LeaveBalanceRepository balanceRepository,
                         AttendanceService attendanceService,
                         AttendancePolicy policy,
                         AuditService auditService) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.leaveTypeRepository = leaveTypeRepository;
        this.balanceRepository = balanceRepository;
        this.attendanceService = attendanceService;
        this.policy = policy;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public ReportTable employeeDirectory(Long departmentId, EmployeeStatus status) {
        requireDepartment(departmentId);

        List<Employee> employees = employeeRepository.findAll(
                EmployeeSpecifications.filter(null, departmentId, null, status), Sort.by("employeeCode"));

        // Phone numbers and addresses are left out on purpose: a report only carries what it needs.
        List<List<String>> rows = employees.stream()
                .map(e -> List.of(
                        e.getEmployeeCode(),
                        e.getFirstName(),
                        e.getLastName(),
                        e.getEmail(),
                        e.getDepartment().getName(),
                        e.getDesignation().getTitle(),
                        e.getJoiningDate().toString(),
                        e.getStatus().name()))
                .toList();

        return new ReportTable("employee-directory-" + policy.today(),
                List.of("Employee Code", "First Name", "Last Name", "Email", "Department",
                        "Designation", "Joining Date", "Status"),
                rows);
    }

    @Transactional(readOnly = true)
    public ReportTable departmentSummary() {
        // [0] = active employees, [1] = inactive employees, per department id.
        Map<Long, long[]> counts = new HashMap<>();
        for (Employee employee : employeeRepository.findAll()) {
            long[] pair = counts.computeIfAbsent(employee.getDepartment().getId(), id -> new long[2]);
            pair[employee.getStatus() == EmployeeStatus.ACTIVE ? 0 : 1]++;
        }

        List<List<String>> rows = new ArrayList<>();
        for (Department department : departmentRepository.findAll(Sort.by("name"))) {
            long[] pair = counts.getOrDefault(department.getId(), new long[2]);
            Employee head = department.getHead();
            rows.add(List.of(
                    department.getName(),
                    head == null ? "" : head.getFirstName() + " " + head.getLastName(),
                    String.valueOf(pair[0]),
                    String.valueOf(pair[1]),
                    String.valueOf(pair[0] + pair[1])));
        }

        return new ReportTable("department-summary-" + policy.today(),
                List.of("Department", "Head", "Active Employees", "Inactive Employees", "Total Employees"),
                rows);
    }

    @Transactional(readOnly = true)
    public ReportTable attendanceMonthly(String month, Long departmentId) {
        requireDepartment(departmentId);

        AttendanceMonthlyReport report = attendanceService.report(month, departmentId);
        List<List<String>> rows = new ArrayList<>();
        for (AttendanceSummaryRow row : report.rows()) {
            rows.add(List.of(
                    row.employeeCode(),
                    row.fullName(),
                    row.departmentName(),
                    String.valueOf(report.workingDays()),
                    String.valueOf(row.daysRecorded()),
                    String.valueOf(row.presentDays()),
                    String.valueOf(row.lateDays()),
                    String.valueOf(row.halfDays()),
                    String.valueOf(row.leaveDays()),
                    String.valueOf(row.absentDays()),
                    String.valueOf(row.missingCheckOuts()),
                    String.valueOf(row.totalWorkedMinutes()),
                    BigDecimal.valueOf(row.totalWorkedMinutes())
                            .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP).toPlainString()));
        }

        return new ReportTable("attendance-" + report.month(),
                List.of("Employee Code", "Name", "Department", "Working Days", "Days Recorded",
                        "Present", "Late", "Half Days", "Leave Days", "Absent Days",
                        "Missing Check-outs", "Worked Minutes", "Worked Hours"),
                rows);
    }

    @Transactional(readOnly = true)
    public ReportTable leaveUtilization(Integer year, Long departmentId) {
        requireDepartment(departmentId);

        int selected = year == null ? policy.today().getYear() : year;
        if (selected < 2000 || selected > 2100) {
            throw new BadRequestException("Year must be between 2000 and 2100");
        }

        List<Employee> employees = employeeRepository.findAll(
                EmployeeSpecifications.filter(null, departmentId, null, EmployeeStatus.ACTIVE),
                Sort.by("employeeCode"));
        List<LeaveType> types = leaveTypeRepository.findByActiveTrueOrderByNameAsc().stream()
                .filter(LeaveType::isRequiresBalance)
                .toList();
        Map<String, LeaveBalance> balances = balanceRepository.findByBalanceYear(selected).stream()
                .collect(Collectors.toMap(
                        b -> key(b.getEmployee().getId(), b.getLeaveType().getId()), b -> b));

        List<List<String>> rows = new ArrayList<>();
        for (Employee employee : employees) {
            for (LeaveType type : types) {
                LeaveBalance balance = balances.get(key(employee.getId(), type.getId()));
                // No row yet means the employee has never used this type: the full yearly amount is available.
                int allocated = balance == null ? type.getAnnualDays() : balance.getAllocatedDays();
                int used = balance == null ? 0 : balance.getUsedDays();
                int pending = balance == null ? 0 : balance.getPendingDays();

                rows.add(List.of(
                        employee.getEmployeeCode(),
                        employee.getFirstName() + " " + employee.getLastName(),
                        employee.getDepartment().getName(),
                        type.getName(),
                        String.valueOf(allocated),
                        String.valueOf(used),
                        String.valueOf(pending),
                        String.valueOf(allocated - used - pending),
                        percent(used, allocated)));
            }
        }

        return new ReportTable("leave-utilization-" + selected,
                List.of("Employee Code", "Name", "Department", "Leave Type", "Allocated",
                        "Used", "Pending", "Available", "Used %"),
                rows);
    }

    /** Turns a report into a CSV file and records the download in the audit log. */
    @Transactional
    public byte[] toCsv(ReportTable table) {
        auditService.record("REPORT_EXPORTED", "Report", null,
                "Exported " + table.name() + " as CSV (" + table.rows().size() + " rows)");
        return CsvWriter.write(table);
    }

    private void requireDepartment(Long departmentId) {
        if (departmentId != null && !departmentRepository.existsById(departmentId)) {
            throw new ResourceNotFoundException("Department", departmentId);
        }
    }

    private String key(Long employeeId, Long leaveTypeId) {
        return employeeId + ":" + leaveTypeId;
    }

    private String percent(int used, int allocated) {
        if (allocated <= 0) {
            return "0.0";
        }
        return BigDecimal.valueOf(used * 100.0 / allocated).setScale(1, RoundingMode.HALF_UP).toPlainString();
    }
}