package com.peoplehub.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.LeaveApplyRequest;
import com.peoplehub.dto.LeaveBalanceResponse;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.Holiday;
import com.peoplehub.entity.LeaveBalance;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.entity.Role;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.LeaveMapper;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.HolidayRepository;
import com.peoplehub.repository.LeaveBalanceRepository;
import com.peoplehub.repository.LeaveRequestRepository;
import com.peoplehub.repository.LeaveTypeRepository;
import com.peoplehub.security.SecurityUtils;
import com.peoplehub.validation.PageRequestFactory;

@Service
public class LeaveService {

    private static final List<String> SORT_FIELDS = List.of("startDate", "createdAt", "status");
    private static final List<LeaveStatus> ACTIVE_STATUSES = List.of(LeaveStatus.PENDING, LeaveStatus.APPROVED);
    private static final int MAX_BACKDATED_DAYS = 7;
    private static final int MAX_FUTURE_DAYS = 365;

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository balanceRepository;
    private final LeaveTypeRepository leaveTypeRepository;
    private final EmployeeRepository employeeRepository;
    private final HolidayRepository holidayRepository;
    private final LeaveMapper mapper;
    private final AttendancePolicy policy;
    private final AuditService auditService;

    public LeaveService(LeaveRequestRepository leaveRequestRepository,
                        LeaveBalanceRepository balanceRepository,
                        LeaveTypeRepository leaveTypeRepository,
                        EmployeeRepository employeeRepository,
                        HolidayRepository holidayRepository,
                        LeaveMapper mapper,
                        AttendancePolicy policy,
                        AuditService auditService) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.balanceRepository = balanceRepository;
        this.leaveTypeRepository = leaveTypeRepository;
        this.employeeRepository = employeeRepository;
        this.holidayRepository = holidayRepository;
        this.mapper = mapper;
        this.policy = policy;
        this.auditService = auditService;
    }

    // ---------- applying ----------

    @Transactional
    public LeaveRequestResponse apply(LeaveApplyRequest request) {
        // Lock the employee row first: all leave actions of one employee now run one after another.
        Employee employee = lockCurrentEmployee();

        LeaveType type = leaveTypeRepository.findById(request.leaveTypeId())
                .orElseThrow(() -> new ResourceNotFoundException("Leave type", request.leaveTypeId()));
        if (!type.isActive()) {
            throw new BusinessRuleException("This leave type is not available");
        }

        LocalDate start = request.startDate();
        LocalDate end = request.endDate();
        validateDates(start, end);

        int days = countWorkingDays(start, end);
        if (days == 0) {
            throw new BadRequestException(
                    "The selected dates contain no working days (weekends and holidays are not counted)");
        }

        if (leaveRequestRepository.countOverlaps(employee.getId(), ACTIVE_STATUSES, start, end) > 0) {
            throw new BusinessRuleException(
                    "These dates overlap another pending or approved leave request of yours");
        }

        if (type.isRequiresBalance()) {
            LeaveBalance balance = balanceFor(employee, type, start.getYear());
            if (days > balance.getAvailableDays()) {
                throw new BusinessRuleException("Insufficient " + type.getName() + " balance: "
                        + balance.getAvailableDays() + " day(s) available, " + days + " requested");
            }
            balance.setPendingDays(balance.getPendingDays() + days);
        }

        LeaveRequest saved = leaveRequestRepository.save(
                new LeaveRequest(employee, type, start, end, days, request.reason().trim()));

        auditService.record("LEAVE_REQUESTED", "LeaveRequest", saved.getId(),
                employee.getEmployeeCode() + " requested " + type.getName() + " from " + start
                        + " to " + end + " (" + days + " working day(s))");
        return mapper.toRequestResponse(saved);
    }

    // ---------- own data ----------

    /** Not read-only, because a balance row is created the first time it is needed. */
    @Transactional
    public List<LeaveBalanceResponse> myBalances(Integer year) {
        int selected = year == null ? policy.today().getYear() : year;
        if (selected < 2000 || selected > 2100) {
            throw new BadRequestException("Year must be between 2000 and 2100");
        }

        Employee employee = lockCurrentEmployee();
        List<LeaveBalanceResponse> result = new ArrayList<>();
        for (LeaveType type : leaveTypeRepository.findByActiveTrueOrderByNameAsc()) {
            if (type.isRequiresBalance()) {
                LeaveBalance balance = balanceFor(employee, type, selected);
                result.add(new LeaveBalanceResponse(type.getId(), type.getName(), selected, true,
                        balance.getAllocatedDays(), balance.getUsedDays(),
                        balance.getPendingDays(), balance.getAvailableDays()));
            } else {
                result.add(new LeaveBalanceResponse(type.getId(), type.getName(), selected, false,
                        null, null, null, null));
            }
        }
        return result;
    }

    @Transactional(readOnly = true)
    public PageResponse<LeaveRequestResponse> myRequests(LeaveStatus status, int page, int size,
                                                         String sortBy, String direction) {
        Long employeeId = SecurityUtils.currentEmployeeId();
        Pageable base = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "createdAt");
        // A second sort key keeps page boundaries stable when many requests share a value.
        Pageable pageable = PageRequest.of(base.getPageNumber(), base.getPageSize(),
                base.getSort().and(Sort.by("id")));

        Page<LeaveRequest> result = status == null
                ? leaveRequestRepository.findByEmployeeId(employeeId, pageable)
                : leaveRequestRepository.findByEmployeeIdAndStatus(employeeId, status, pageable);
        return PageResponse.from(result.map(mapper::toRequestResponse));
    }

    @Transactional(readOnly = true)
    public LeaveRequestResponse get(Long id) {
        LeaveRequest request = leaveRequestRepository.fetchById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request", id));

        boolean owner = request.getEmployee().getId().equals(SecurityUtils.currentEmployeeId());
        // Plain employees only ever see their own. For others the request "does not exist".
        if (!owner && SecurityUtils.currentRole() == Role.EMPLOYEE) {
            throw new ResourceNotFoundException("Leave request", id);
        }
        return mapper.toRequestResponse(request);
    }

    // ---------- cancelling ----------

    @Transactional
    public LeaveRequestResponse cancel(Long id) {
        Employee employee = lockCurrentEmployee();

        LeaveRequest request = leaveRequestRepository.fetchById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request", id));
        if (!request.getEmployee().getId().equals(employee.getId())) {
            throw new ResourceNotFoundException("Leave request", id);
        }
        if (request.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("Only pending requests can be cancelled. This request is "
                    + request.getStatus());
        }

        releasePending(request);
        request.setStatus(LeaveStatus.CANCELLED);

        auditService.record("LEAVE_CANCELLED", "LeaveRequest", id,
                employee.getEmployeeCode() + " cancelled " + request.getLeaveType().getName()
                        + " from " + request.getStartDate() + " to " + request.getEndDate());
        return mapper.toRequestResponse(request);
    }

    // ---------- helpers ----------

    private Employee lockCurrentEmployee() {
        Long employeeId = SecurityUtils.currentEmployeeId();
        return employeeRepository.findByIdForUpdate(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
    }

    private void validateDates(LocalDate start, LocalDate end) {
        if (start.isAfter(end)) {
            throw new BadRequestException("Start date cannot be after end date");
        }
        if (start.getYear() != end.getYear()) {
            throw new BadRequestException(
                    "A leave request cannot span two calendar years. Submit one request for each year");
        }
        LocalDate today = policy.today();
        if (start.isBefore(today.minusDays(MAX_BACKDATED_DAYS))) {
            throw new BadRequestException(
                    "Leave cannot start more than " + MAX_BACKDATED_DAYS + " days in the past");
        }
        if (end.isAfter(today.plusDays(MAX_FUTURE_DAYS))) {
            throw new BadRequestException("Leave cannot end more than " + MAX_FUTURE_DAYS + " days ahead");
        }
    }

    /** Weekdays between the two dates (inclusive), minus holidays. */
    private int countWorkingDays(LocalDate start, LocalDate end) {
        Set<LocalDate> holidays = holidayRepository.findByHolidayDateBetweenOrderByHolidayDate(start, end)
                .stream().map(Holiday::getHolidayDate).collect(Collectors.toSet());

        int count = 0;
        for (LocalDate day = start; !day.isAfter(end); day = day.plusDays(1)) {
            DayOfWeek weekday = day.getDayOfWeek();
            boolean weekend = weekday == DayOfWeek.SATURDAY || weekday == DayOfWeek.SUNDAY;
            if (!weekend && !holidays.contains(day)) {
                count++;
            }
        }
        return count;
    }

    private LeaveBalance balanceFor(Employee employee, LeaveType type, int year) {
        return balanceRepository
                .findByEmployeeIdAndLeaveTypeIdAndBalanceYear(employee.getId(), type.getId(), year)
                .orElseGet(() -> balanceRepository.save(
                        new LeaveBalance(employee, type, year, type.getAnnualDays())));
    }

    // Looks the balance up by id, not by the type's current flag, so days are returned even if
    // an admin changed the type after the request was made.
    private void releasePending(LeaveRequest request) {
        balanceRepository.findByEmployeeIdAndLeaveTypeIdAndBalanceYear(
                        request.getEmployee().getId(), request.getLeaveType().getId(),
                        request.getStartDate().getYear())
                .ifPresent(balance -> balance.setPendingDays(
                        Math.max(0, balance.getPendingDays() - request.getDays())));
    }
}