package com.peoplehub.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.AccountCredentials;
import com.peoplehub.dto.EmployeeCreateRequest;
import com.peoplehub.dto.EmployeeCreatedResponse;
import com.peoplehub.dto.EmployeeRequest;
import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.dto.EmployeeStatusRequest;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.Role;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.EmployeeMapper;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.DesignationRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.EmployeeSpecifications;
import com.peoplehub.security.SecurityUtils;
import com.peoplehub.validation.PageRequestFactory;

@Service
public class EmployeeService {

    private static final List<String> SORT_FIELDS = List.of(
            "firstName", "lastName", "employeeCode", "email", "joiningDate", "status", "createdAt");
    private static final long MAX_FUTURE_JOINING_DAYS = 365;

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final AccountService accountService;
    private final AuditService auditService;
    private final EmployeeMapper mapper;

    public EmployeeService(EmployeeRepository employeeRepository,
                           DepartmentRepository departmentRepository,
                           DesignationRepository designationRepository,
                           AccountService accountService,
                           AuditService auditService,
                           EmployeeMapper mapper) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.designationRepository = designationRepository;
        this.accountService = accountService;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public PageResponse<EmployeeResponse> list(String search, Long departmentId, Long designationId,
                                               EmployeeStatus status, int page, int size,
                                               String sortBy, String direction) {
        Pageable pageable = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "firstName");
        Page<Employee> result = employeeRepository.findAll(
                EmployeeSpecifications.filter(search, departmentId, designationId, status), pageable);
        return PageResponse.from(result.map(mapper::toResponse));
    }

    @Transactional(readOnly = true)
    public EmployeeResponse get(Long id) {
        return mapper.toResponse(findOrThrow(id));
    }

    @Transactional
    public EmployeeCreatedResponse create(EmployeeCreateRequest request) {
        Role role = request.role() == null ? Role.EMPLOYEE : request.role();
        accountService.assertCanAssign(role);

        String code = request.employeeCode().trim().toUpperCase();
        String email = request.email().trim().toLowerCase();

        if (employeeRepository.existsByEmployeeCode(code)) {
            throw new DuplicateResourceException("An employee with code '" + code + "' already exists");
        }
        if (employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An employee with email '" + email + "' already exists");
        }
        validateJoiningDate(request.joiningDate());

        Department department = findDepartment(request.departmentId());
        Designation designation = findDesignation(request.designationId());

        Employee employee = new Employee(code, request.firstName().trim(), request.lastName().trim(),
                email, request.joiningDate(), department, designation);
        employee.setPhone(normalize(request.phone()));
        employee.setAddress(normalize(request.address()));
        Employee saved = employeeRepository.save(employee);

        AccountCredentials account = accountService.createAccountFor(saved, role);
        auditService.record("EMPLOYEE_CREATED", "Employee", saved.getId(),
                "Created employee " + code + " with a " + role + " account");
        return new EmployeeCreatedResponse(mapper.toResponse(saved), account);
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = findOrThrow(id);
        accountService.assertActorMayManage(id, false);

        String code = request.employeeCode().trim().toUpperCase();
        String email = request.email().trim().toLowerCase();

        if (!employee.getEmployeeCode().equalsIgnoreCase(code)) {
            throw new BusinessRuleException("The employee code cannot be changed after creation");
        }
        if (employeeRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateResourceException("An employee with email '" + email + "' already exists");
        }
        validateJoiningDate(request.joiningDate());

        Department department = findDepartment(request.departmentId());
        Designation designation = findDesignation(request.designationId());

        boolean movingDepartment = !employee.getDepartment().getId().equals(department.getId());
        if (movingDepartment && departmentRepository.existsByHeadId(id)) {
            throw new BusinessRuleException("This employee is a department head. "
                    + "Assign a different head before moving them to another department.");
        }

        String firstName = request.firstName().trim();
        String lastName = request.lastName().trim();
        String phone = normalize(request.phone());
        String address = normalize(request.address());

        List<String> changes = new ArrayList<>();
        track(changes, "firstName", employee.getFirstName(), firstName);
        track(changes, "lastName", employee.getLastName(), lastName);
        track(changes, "email", employee.getEmail(), email);
        track(changes, "phone", employee.getPhone(), phone);
        track(changes, "address", employee.getAddress(), address);
        track(changes, "joiningDate", employee.getJoiningDate(), request.joiningDate());
        track(changes, "department", employee.getDepartment().getId(), department.getId());
        track(changes, "designation", employee.getDesignation().getId(), designation.getId());

        employee.setFirstName(firstName);
        employee.setLastName(lastName);
        employee.setEmail(email);
        employee.setPhone(phone);
        employee.setAddress(address);
        employee.setJoiningDate(request.joiningDate());
        employee.setDepartment(department);
        employee.setDesignation(designation);
        accountService.syncEmail(id, email);

        Employee saved = employeeRepository.save(employee);
        if (!changes.isEmpty()) {
            auditService.record("EMPLOYEE_UPDATED", "Employee", id,
                    "Changed " + code + ": " + String.join(", ", changes));
        }
        return mapper.toResponse(saved);
    }

    @Transactional
    public EmployeeResponse changeStatus(Long id, EmployeeStatusRequest request) {
        Employee employee = findOrThrow(id);
        accountService.assertActorMayManage(id, true);

        if (request.status() == EmployeeStatus.INACTIVE) {
            if (id.equals(SecurityUtils.currentEmployeeId())) {
                throw new BusinessRuleException("You cannot deactivate your own account");
            }
            if (departmentRepository.existsByHeadId(id)) {
                throw new BusinessRuleException("This employee is a department head. "
                        + "Assign a different head before deactivating them.");
            }
            accountService.assertNotLastActiveAdmin(id);
        }

        EmployeeStatus previous = employee.getStatus();
        employee.setStatus(request.status());
        Employee saved = employeeRepository.save(employee);

        if (previous != request.status()) {
            auditService.record("EMPLOYEE_STATUS_CHANGED", "Employee", id,
                    "Status of " + employee.getEmployeeCode() + " changed from "
                            + previous + " to " + request.status());
        }
        return mapper.toResponse(saved);
    }

    private static void track(List<String> changes, String field, Object before, Object after) {
        if (!Objects.equals(before, after)) {
            changes.add(field);
        }
    }

    private void validateJoiningDate(LocalDate joiningDate) {
        if (joiningDate.isAfter(LocalDate.now().plusDays(MAX_FUTURE_JOINING_DAYS))) {
            throw new BadRequestException("Joining date cannot be more than "
                    + MAX_FUTURE_JOINING_DAYS + " days in the future");
        }
    }

    private Employee findOrThrow(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private Department findDepartment(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private Designation findDesignation(Long id) {
        return designationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Designation", id));
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}