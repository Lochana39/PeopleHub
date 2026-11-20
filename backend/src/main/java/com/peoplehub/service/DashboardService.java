package com.peoplehub.service;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.AttendanceMonthlyReport;
import com.peoplehub.dto.AttendanceSummaryRow;
import com.peoplehub.dto.DailyAttendanceCount;
import com.peoplehub.dto.DepartmentCount;
import com.peoplehub.dto.EmployeeDashboardResponse;
import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.ManagementDashboardResponse;
import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.AttendanceStatus;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.Holiday;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.EmployeeMapper;
import com.peoplehub.mapper.LeaveMapper;
import com.peoplehub.repository.AttendanceRepository;
import com.peoplehub.repository.AttendanceSpecifications;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.EmployeeSpecifications;
import com.peoplehub.repository.HolidayRepository;
import com.peoplehub.repository.LeaveRequestRepository;
import com.peoplehub.repository.LeaveRequestSpecifications;
import com.peoplehub.security.SecurityUtils;

@Service
public class DashboardService {

    private static final int RECENT_LIMIT = 5;
    private static final int UPCOMING_LIMIT = 10;
    private static final int UPCOMING_DAYS = 7;

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final HolidayRepository holidayRepository;
    private final EmployeeMapper employeeMapper;
    private final LeaveMapper leaveMapper;
    private final AttendancePolicy policy;
    private final AttendanceService attendanceService;
    private final LeaveService leaveService;

    public DashboardService(EmployeeRepository employeeRepository,
                            DepartmentRepository departmentRepository,
                            AttendanceRepository attendanceRepository,
                            LeaveRequestRepository leaveRequestRepository,
                            HolidayRepository holidayRepository,
                            EmployeeMapper employeeMapper,
                            LeaveMapper leaveMapper,
                            AttendancePolicy policy,
                            AttendanceService attendanceService,
                            LeaveService leaveService) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.holidayRepository = holidayRepository;
        this.employeeMapper = employeeMapper;
        this.leaveMapper = leaveMapper;
        this.policy = policy;
        this.attendanceService = attendanceService;
        this.leaveService = leaveService;
    }

    // ---------- ADMIN and HR ----------

    @Transactional(readOnly = true)
    public ManagementDashboardResponse management(Long departmentId) {
        if (departmentId != null && !departmentRepository.existsById(departmentId)) {
            throw new ResourceNotFoundException("Department", departmentId);
        }

        Instant now = policy.now();
        LocalDate today = policy.localDate(now);
        boolean workingDay = isWeekday(today) && !holidayRepository.existsByHolidayDate(today);

        // Active employees in scope.
        List<Employee> active = employeeRepository.findAll(
                EmployeeSpecifications.filter(null, departmentId, null, EmployeeStatus.ACTIVE),
                Sort.by("firstName"));
        Set<Long> activeIds = active.stream().map(Employee::getId).collect(Collectors.toSet());
        long totalEmployees = employeeRepository.count(
                EmployeeSpecifications.filter(null, departmentId, null, null));

        // Attendance of the last 7 days (today included), active employees only.
        List<Attendance> weekRecords = attendanceRepository.findAll(
                        AttendanceSpecifications.filter(null, departmentId, today.minusDays(6), today,
                                null, false, today),
                        Sort.by("workDate"))
                .stream()
                .filter(record -> activeIds.contains(record.getEmployee().getId()))
                .toList();

        Set<Long> presentIds = weekRecords.stream()
                .filter(record -> record.getWorkDate().equals(today))
                .map(record -> record.getEmployee().getId())
                .collect(Collectors.toSet());

        // Approved leave only counts on working days.
        Set<Long> onLeaveIds = new HashSet<>();
        if (workingDay) {
            leaveRequestRepository.findByStatusOverlapping(LeaveStatus.APPROVED, today, today).stream()
                    .map(leave -> leave.getEmployee().getId())
                    .filter(activeIds::contains)
                    .forEach(onLeaveIds::add);
        }

        // Who was expected to work today and has neither checked in nor is on leave.
        Set<Long> covered = new HashSet<>(presentIds);
        covered.addAll(onLeaveIds);
        long notCheckedIn = workingDay
                ? active.stream()
                        .filter(e -> !e.getJoiningDate().isAfter(today))
                        .map(Employee::getId)
                        .filter(id -> !covered.contains(id))
                        .count()
                : 0;
        long absent = policy.graceEnded(now) ? notCheckedIn : 0;

        Page<LeaveRequest> pending = leaveRequestRepository.findAll(
                LeaveRequestSpecifications.filter(null, departmentId, null, LeaveStatus.PENDING, null, null),
                PageRequest.of(0, RECENT_LIMIT, Sort.by("createdAt").and(Sort.by("id"))));

        Page<LeaveRequest> upcoming = leaveRequestRepository.findAll(
                LeaveRequestSpecifications.filter(null, departmentId, null, LeaveStatus.APPROVED,
                        today, today.plusDays(UPCOMING_DAYS)),
                PageRequest.of(0, UPCOMING_LIMIT, Sort.by("startDate").and(Sort.by("id"))));

        List<EmployeeResponse> recentEmployees = employeeRepository.findAll(
                        EmployeeSpecifications.filter(null, departmentId, null, null),
                        PageRequest.of(0, RECENT_LIMIT, Sort.by(Sort.Direction.DESC, "createdAt", "id")))
                .map(employeeMapper::toResponse).getContent();

        long missingCheckOuts = attendanceRepository.count(
                AttendanceSpecifications.filter(null, departmentId, today.minusDays(30), null,
                        null, true, today));

        // Department chart: every department, including those with 0 active employees.
        List<Department> departments = departmentRepository.findAll(Sort.by("name"));
        Map<Long, Long> activePerDepartment = active.stream()
                .collect(Collectors.groupingBy(e -> e.getDepartment().getId(), Collectors.counting()));
        List<DepartmentCount> distribution = departments.stream()
                .filter(d -> departmentId == null || d.getId().equals(departmentId))
                .map(d -> new DepartmentCount(d.getId(), d.getName(), activePerDepartment.getOrDefault(d.getId(), 0L)))
                .sorted(Comparator.comparing(DepartmentCount::departmentName))
                .toList();

        return new ManagementDashboardResponse(
                today,
                policy.zone().getId(),
                now,
                workingDay,
                departmentId,
                totalEmployees,
                active.size(),
                departments.size(),
                presentIds.size(),
                onLeaveIds.size(),
                notCheckedIn,
                absent,
                pending.getTotalElements(),
                missingCheckOuts,
                recentEmployees,
                toLeaveResponses(pending),
                toLeaveResponses(upcoming),
                dailyCounts(weekRecords, today),
                distribution);
    }

    // ---------- every signed-in user ----------

    /** Not read-only, because the balances are created the first time they are needed. */
    @Transactional
    public EmployeeDashboardResponse employee() {
        Long employeeId = SecurityUtils.currentEmployeeId();
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));

        AttendanceMonthlyReport report = attendanceService.myReport(null);
        AttendanceSummaryRow monthSummary = report.rows().isEmpty() ? null : report.rows().get(0);

        return new EmployeeDashboardResponse(
                "Welcome back, " + employee.getFirstName(),
                employeeMapper.toResponse(employee),
                attendanceService.today(),
                report.month(),
                monthSummary,
                leaveService.myBalances(null),
                leaveService.myRequests(LeaveStatus.PENDING, 0, 1, null, "desc").totalElements(),
                attendanceService.myHistory(null, null, 0, RECENT_LIMIT, null, "desc").content(),
                leaveService.myRequests(null, 0, RECENT_LIMIT, null, "desc").content());
    }

    // ---------- helpers ----------

    private List<DailyAttendanceCount> dailyCounts(List<Attendance> weekRecords, LocalDate today) {
        Set<LocalDate> holidays = holidayRepository
                .findByHolidayDateBetweenOrderByHolidayDate(today.minusDays(6), today)
                .stream().map(Holiday::getHolidayDate).collect(Collectors.toSet());

        List<DailyAttendanceCount> days = new ArrayList<>();
        for (int back = 6; back >= 0; back--) {
            LocalDate day = today.minusDays(back);
            List<Attendance> records = weekRecords.stream()
                    .filter(record -> record.getWorkDate().equals(day))
                    .toList();
            days.add(new DailyAttendanceCount(
                    day,
                    isWeekday(day) && !holidays.contains(day),
                    records.size(),
                    countStatus(records, AttendanceStatus.PRESENT),
                    countStatus(records, AttendanceStatus.LATE),
                    countStatus(records, AttendanceStatus.HALF_DAY)));
        }
        return days;
    }

    private int countStatus(List<Attendance> records, AttendanceStatus status) {
        return (int) records.stream().filter(record -> record.getStatus() == status).count();
    }

    private List<LeaveRequestResponse> toLeaveResponses(Page<LeaveRequest> page) {
        return page.getContent().stream().map(leaveMapper::toRequestResponse).toList();
    }

    private boolean isWeekday(LocalDate day) {
        DayOfWeek weekday = day.getDayOfWeek();
        return weekday != DayOfWeek.SATURDAY && weekday != DayOfWeek.SUNDAY;
    }
}