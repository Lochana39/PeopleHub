package com.peoplehub.service;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.AttendanceCorrectionRequest;
import com.peoplehub.dto.AttendanceMonthlyReport;
import com.peoplehub.dto.AttendanceResponse;
import com.peoplehub.dto.AttendanceSummaryRow;
import com.peoplehub.dto.AttendanceTodayResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.AttendanceStatus;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.Holiday;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.AttendanceMapper;
import com.peoplehub.repository.AttendanceRepository;
import com.peoplehub.repository.AttendanceSpecifications;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.EmployeeSpecifications;
import com.peoplehub.repository.HolidayRepository;
import com.peoplehub.repository.LeaveRequestRepository;
import com.peoplehub.security.SecurityUtils;
import com.peoplehub.validation.PageRequestFactory;

@Service
public class AttendanceService {

    private static final List<String> SORT_FIELDS = List.of("workDate", "checkInAt", "status");

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final HolidayRepository holidayRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final AttendanceMapper mapper;
    private final AttendancePolicy policy;
    private final AuditService auditService;

    public AttendanceService(AttendanceRepository attendanceRepository,
                             EmployeeRepository employeeRepository,
                             HolidayRepository holidayRepository,
                             LeaveRequestRepository leaveRequestRepository,
                             AttendanceMapper mapper,
                             AttendancePolicy policy,
                             AuditService auditService) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.holidayRepository = holidayRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.mapper = mapper;
        this.policy = policy;
        this.auditService = auditService;
    }

    // ---------- check-in and check-out ----------

    @Transactional
    public AttendanceResponse checkIn() {
        Long employeeId = SecurityUtils.currentEmployeeId();
        Instant now = policy.now();
        LocalDate today = policy.localDate(now);

        if (attendanceRepository.findByEmployeeIdAndWorkDate(employeeId, today).isPresent()) {
            throw new BusinessRuleException("You have already checked in today");
        }

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
        Attendance record = new Attendance(employee, today, now, null, policy.statusFor(now, null));

        try {
            // saveAndFlush makes the unique key fire now, so two simultaneous requests cannot both win.
            return mapper.toResponse(attendanceRepository.saveAndFlush(record));
        } catch (DataIntegrityViolationException ex) {
            throw new BusinessRuleException("You have already checked in today");
        }
    }

    @Transactional
    public AttendanceResponse checkOut() {
        Long employeeId = SecurityUtils.currentEmployeeId();
        Instant now = policy.now();
        LocalDate today = policy.localDate(now);

        Attendance record = attendanceRepository.findByEmployeeIdAndWorkDate(employeeId, today)
                .orElseThrow(() -> new BusinessRuleException("You have not checked in today"));
        if (record.getCheckOutAt() != null) {
            throw new BusinessRuleException("You have already checked out today");
        }

        record.setCheckOutAt(now);
        record.setStatus(policy.statusFor(record.getCheckInAt(), now));
        return mapper.toResponse(record);
    }

    @Transactional(readOnly = true)
    public AttendanceTodayResponse today() {
        LocalDate today = policy.today();
        Optional<Attendance> record = attendanceRepository
                .findByEmployeeIdAndWorkDate(SecurityUtils.currentEmployeeId(), today);

        String state = record
                .map(r -> r.getCheckOutAt() == null ? "CHECKED_IN" : "CHECKED_OUT")
                .orElse("NOT_CHECKED_IN");
        return new AttendanceTodayResponse(today, policy.zone().getId(), state,
                record.map(mapper::toResponse).orElse(null));
    }

    // ---------- reading records ----------

    @Transactional(readOnly = true)
    public PageResponse<AttendanceResponse> myHistory(LocalDate from, LocalDate to, int page, int size,
                                                      String sortBy, String direction) {
        return list(SecurityUtils.currentEmployeeId(), null, from, to, null, false,
                page, size, sortBy, direction);
    }

    @Transactional(readOnly = true)
    public PageResponse<AttendanceResponse> listForEmployee(Long employeeId, LocalDate from, LocalDate to,
                                                            int page, int size, String sortBy, String direction) {
        if (!employeeRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Employee", employeeId);
        }
        return list(employeeId, null, from, to, null, false, page, size, sortBy, direction);
    }

    @Transactional(readOnly = true)
    public PageResponse<AttendanceResponse> list(Long employeeId, Long departmentId, LocalDate from, LocalDate to,
                                                 AttendanceStatus status, Boolean missingCheckOut,
                                                 int page, int size, String sortBy, String direction) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("'from' must not be after 'to'");
        }
        Pageable base = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "workDate");
        // A second sort key keeps page boundaries stable when many records share the same date.
        Pageable pageable = PageRequest.of(base.getPageNumber(), base.getPageSize(),
                base.getSort().and(Sort.by("id")));

        return PageResponse.from(attendanceRepository.findAll(
                AttendanceSpecifications.filter(employeeId, departmentId, from, to, status,
                        Boolean.TRUE.equals(missingCheckOut), policy.today()),
                pageable).map(mapper::toResponse));
    }

    // ---------- monthly reports ----------

    @Transactional(readOnly = true)
    public AttendanceMonthlyReport myReport(String month) {
        return buildReport(parseMonth(month), null, SecurityUtils.currentEmployeeId());
    }

    @Transactional(readOnly = true)
    public AttendanceMonthlyReport report(String month, Long departmentId) {
        return buildReport(parseMonth(month), departmentId, null);
    }

    private AttendanceMonthlyReport buildReport(YearMonth month, Long departmentId, Long employeeId) {
        LocalDate today = policy.today();
        LocalDate monthStart = month.atDay(1);
        LocalDate monthEnd = month.atEndOfMonth();
        // Days after today have not happened yet, so they are never counted as absent or as leave.
        LocalDate elapsedEnd = monthEnd.isAfter(today) ? today : monthEnd;

        List<Attendance> records = attendanceRepository.findAll(
                AttendanceSpecifications.filter(employeeId, departmentId, monthStart, monthEnd,
                        null, false, today),
                Sort.by("workDate"));

        // Everyone who should appear: active employees, plus anyone who has a record in this month.
        Map<Long, Employee> employees = new LinkedHashMap<>();
        if (employeeId != null) {
            Employee employee = employeeRepository.findById(employeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
            employees.put(employee.getId(), employee);
        } else {
            employeeRepository.findAll(
                    EmployeeSpecifications.filter(null, departmentId, null, EmployeeStatus.ACTIVE),
                    Sort.by("firstName")).forEach(e -> employees.put(e.getId(), e));
        }
        records.forEach(r -> employees.putIfAbsent(r.getEmployee().getId(), r.getEmployee()));

        // Working days so far this month: weekdays that are not holidays.
        Set<LocalDate> holidays = holidayRepository
                .findByHolidayDateBetweenOrderByHolidayDate(monthStart, monthEnd)
                .stream().map(Holiday::getHolidayDate).collect(Collectors.toSet());
        List<LocalDate> workingDays = new ArrayList<>();
        for (LocalDate day = monthStart; !day.isAfter(elapsedEnd); day = day.plusDays(1)) {
            DayOfWeek weekday = day.getDayOfWeek();
            boolean weekend = weekday == DayOfWeek.SATURDAY || weekday == DayOfWeek.SUNDAY;
            if (!weekend && !holidays.contains(day)) {
                workingDays.add(day);
            }
        }

        Map<Long, List<Attendance>> recordsByEmployee = records.stream()
                .collect(Collectors.groupingBy(r -> r.getEmployee().getId()));
        Map<Long, List<LeaveRequest>> leavesByEmployee = leaveRequestRepository
                .findByStatusOverlapping(LeaveStatus.APPROVED, monthStart, monthEnd).stream()
                .filter(leave -> employees.containsKey(leave.getEmployee().getId()))
                .collect(Collectors.groupingBy(leave -> leave.getEmployee().getId()));

        List<AttendanceSummaryRow> rows = employees.values().stream()
                .map(e -> toRow(e,
                        recordsByEmployee.getOrDefault(e.getId(), List.of()),
                        leavesByEmployee.getOrDefault(e.getId(), List.of()),
                        workingDays, monthStart, elapsedEnd, today))
                .sorted(Comparator.comparing(AttendanceSummaryRow::fullName))
                .toList();

        return new AttendanceMonthlyReport(month.toString(), workingDays.size(), rows);
    }

    private AttendanceSummaryRow toRow(Employee employee, List<Attendance> records, List<LeaveRequest> leaves,
                                       List<LocalDate> workingDays, LocalDate monthStart,
                                       LocalDate elapsedEnd, LocalDate today) {
        // Days this employee was expected to work: working days on or after the joining date.
        Set<LocalDate> expected = workingDays.stream()
                .filter(day -> !day.isBefore(employee.getJoiningDate()))
                .collect(Collectors.toSet());

        Set<LocalDate> recorded = records.stream()
                .map(Attendance::getWorkDate)
                .filter(expected::contains)
                .collect(Collectors.toSet());

        // Approved leave days that fall on expected working days, up to today.
        Set<LocalDate> leaveDates = new HashSet<>();
        for (LeaveRequest leave : leaves) {
            LocalDate first = leave.getStartDate().isAfter(monthStart) ? leave.getStartDate() : monthStart;
            LocalDate last = leave.getEndDate().isBefore(elapsedEnd) ? leave.getEndDate() : elapsedEnd;
            for (LocalDate day = first; !day.isAfter(last); day = day.plusDays(1)) {
                if (expected.contains(day)) {
                    leaveDates.add(day);
                }
            }
        }

        // A day counts once, even if the employee checked in during approved leave.
        Set<LocalDate> covered = new HashSet<>(recorded);
        covered.addAll(leaveDates);
        int absent = expected.size() - covered.size();

        int present = (int) records.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
        int late = (int) records.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
        int half = (int) records.stream().filter(r -> r.getStatus() == AttendanceStatus.HALF_DAY).count();
        int missing = (int) records.stream()
                .filter(r -> r.getCheckOutAt() == null && r.getWorkDate().isBefore(today)).count();
        long worked = records.stream()
                .filter(r -> r.getCheckOutAt() != null)
                .mapToLong(r -> Duration.between(r.getCheckInAt(), r.getCheckOutAt()).toMinutes())
                .sum();

        return new AttendanceSummaryRow(employee.getId(), employee.getEmployeeCode(),
                employee.getFirstName() + " " + employee.getLastName(),
                employee.getDepartment().getName(),
                records.size(), present, late, half, leaveDates.size(), absent, missing, worked);
    }

    private YearMonth parseMonth(String month) {
        if (month == null || month.isBlank()) {
            return YearMonth.from(policy.today());
        }
        try {
            return YearMonth.parse(month.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Month must be in the format yyyy-MM, for example 2026-11");
        }
    }

    // ---------- corrections ----------

    @Transactional
    public AttendanceResponse correct(Long id, AttendanceCorrectionRequest request) {
        Attendance record = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record", id));

        if (record.getEmployee().getId().equals(SecurityUtils.currentEmployeeId())) {
            throw new BusinessRuleException("You cannot correct your own attendance record");
        }
        if (request.checkInTime() == null && request.checkOutTime() == null) {
            throw new BadRequestException("Provide a check-in time, a check-out time, or both");
        }

        Instant newCheckIn = request.checkInTime() == null
                ? record.getCheckInAt()
                : policy.toInstant(record.getWorkDate(), request.checkInTime());
        Instant newCheckOut = request.checkOutTime() == null
                ? record.getCheckOutAt()
                : policy.toInstant(record.getWorkDate(), request.checkOutTime());

        Instant now = policy.now();
        if (newCheckIn.isAfter(now) || (newCheckOut != null && newCheckOut.isAfter(now))) {
            throw new BadRequestException("Corrected times cannot be in the future");
        }
        if (newCheckOut != null && !newCheckOut.isAfter(newCheckIn)) {
            throw new BadRequestException("Check-out must be after check-in");
        }

        List<String> changes = new ArrayList<>();
        if (!Objects.equals(newCheckIn, record.getCheckInAt())) {
            changes.add("check-in");
        }
        if (!Objects.equals(newCheckOut, record.getCheckOutAt())) {
            changes.add("check-out");
        }

        String reason = request.reason().trim();
        record.setCheckInAt(newCheckIn);
        record.setCheckOutAt(newCheckOut);
        record.setStatus(policy.statusFor(newCheckIn, newCheckOut));
        record.setCorrected(true);
        record.setCorrectionReason(reason);

        auditService.record("ATTENDANCE_CORRECTED", "Attendance", id,
                "Corrected " + record.getEmployee().getEmployeeCode() + " on " + record.getWorkDate()
                        + " (" + (changes.isEmpty() ? "no time changed" : String.join(", ", changes))
                        + "). Reason: " + reason);

        return mapper.toResponse(record);
    }
}