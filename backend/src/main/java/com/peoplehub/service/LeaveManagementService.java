package com.peoplehub.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.LeaveRequest;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.entity.User;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.LeaveMapper;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.LeaveBalanceRepository;
import com.peoplehub.repository.LeaveRequestRepository;
import com.peoplehub.repository.LeaveRequestSpecifications;
import com.peoplehub.repository.UserRepository;
import com.peoplehub.security.SecurityUtils;
import com.peoplehub.validation.PageRequestFactory;

/** What ADMIN and HR do with leave requests: list them and approve or reject them. */
@Service
public class LeaveManagementService {

    private static final List<String> SORT_FIELDS = List.of("startDate", "createdAt", "status");

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository balanceRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final LeaveMapper mapper;
    private final AttendancePolicy policy;
    private final AuditService auditService;
    private final TransactionTemplate transactionTemplate;

    public LeaveManagementService(LeaveRequestRepository leaveRequestRepository,
                                  LeaveBalanceRepository balanceRepository,
                                  EmployeeRepository employeeRepository,
                                  UserRepository userRepository,
                                  LeaveMapper mapper,
                                  AttendancePolicy policy,
                                  AuditService auditService,
                                  TransactionTemplate transactionTemplate) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.balanceRepository = balanceRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.policy = policy;
        this.auditService = auditService;
        this.transactionTemplate = transactionTemplate;
    }

    @Transactional(readOnly = true)
    public PageResponse<LeaveRequestResponse> list(Long employeeId, Long departmentId, Long leaveTypeId,
                                                   LeaveStatus status, LocalDate from, LocalDate to,
                                                   int page, int size, String sortBy, String direction) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("'from' must not be after 'to'");
        }
        Pageable base = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "createdAt");
        // A second sort key keeps page boundaries stable when many requests share a value.
        Pageable pageable = PageRequest.of(base.getPageNumber(), base.getPageSize(),
                base.getSort().and(Sort.by("id")));

        return PageResponse.from(leaveRequestRepository.findAll(
                LeaveRequestSpecifications.filter(employeeId, departmentId, leaveTypeId, status, from, to),
                pageable).map(mapper::toRequestResponse));
    }

    public LeaveRequestResponse approve(Long id) {
        Long ownerId = ownerOf(id);
        return transactionTemplate.execute(tx -> decide(id, ownerId, true, null));
    }

    public LeaveRequestResponse reject(Long id, String reason) {
        Long ownerId = ownerOf(id);
        return transactionTemplate.execute(tx -> decide(id, ownerId, false, reason.trim()));
    }

    // The owner's id is read first, in its own short step. The real work then starts in a new
    // transaction whose very first statement locks that employee, just like apply and cancel do.
    private Long ownerOf(Long id) {
        return leaveRequestRepository.findEmployeeIdById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request", id));
    }

    private LeaveRequestResponse decide(Long id, Long ownerId, boolean approve, String reason) {
        // 1. Lock the owner first (same order everywhere, so locks can never deadlock).
        employeeRepository.findByIdForUpdate(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", ownerId));

        // 2. Only now read the request, so we see the latest state.
        LeaveRequest request = leaveRequestRepository.fetchById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request", id));

        if (request.getEmployee().getId().equals(SecurityUtils.currentEmployeeId())) {
            throw new BusinessRuleException("You cannot approve or reject your own leave request");
        }
        if (request.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("Only pending requests can be "
                    + (approve ? "approved" : "rejected") + ". This request is " + request.getStatus());
        }

        // Approve: pending days become used days. Reject: pending days are given back.
        balanceRepository.findByEmployeeIdAndLeaveTypeIdAndBalanceYear(
                        ownerId, request.getLeaveType().getId(), request.getStartDate().getYear())
                .ifPresent(balance -> {
                    balance.setPendingDays(Math.max(0, balance.getPendingDays() - request.getDays()));
                    if (approve) {
                        balance.setUsedDays(balance.getUsedDays() + request.getDays());
                    }
                });

        User decider = userRepository.findByIdWithEmployee(SecurityUtils.currentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", SecurityUtils.currentUserId()));
        request.setStatus(approve ? LeaveStatus.APPROVED : LeaveStatus.REJECTED);
        request.setDecidedBy(decider);
        request.setDecidedAt(policy.now());
        request.setRejectionReason(approve ? null : reason);

        String summary = request.getEmployee().getEmployeeCode() + " " + request.getLeaveType().getName()
                + " " + request.getStartDate() + " to " + request.getEndDate();
        auditService.record(approve ? "LEAVE_APPROVED" : "LEAVE_REJECTED", "LeaveRequest", id,
                approve ? "Approved " + summary : "Rejected " + summary + ". Reason: " + reason);

        return mapper.toRequestResponse(request);
    }
}