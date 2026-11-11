package com.peoplehub.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.EmployeeRequest;
import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.dto.EmployeeStatusRequest;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Designation;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.EmployeeMapper;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.DesignationRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.repository.EmployeeSpecifications;
import com.peoplehub.validation.PageRequestFactory;

@Service
public class EmployeeService {

    private static final List<String> SORT_FIELDS = List.of(
            "firstName", "lastName", "employeeCode", "email", "joiningDate", "status", "createdAt");
    private static final long MAX_FUTURE_JOINING_DAYS = 365;

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final EmployeeMapper mapper;

    public EmployeeService(EmployeeRepository employeeRepository,
                           DepartmentRepository departmentRepository,
                           DesignationRepository designationRepository,
                           EmployeeMapper mapper) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.designationRepository = designationRepository;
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
    public EmployeeResponse create(EmployeeRequest request) {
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

        return mapper.toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = findOrThrow(id);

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

        employee.setFirstName(request.firstName().trim());
        employee.setLastName(request.lastName().trim());
        employee.setEmail(email);
        employee.setPhone(normalize(request.phone()));
        employee.setAddress(normalize(request.address()));
        employee.setJoiningDate(request.joiningDate());
        employee.setDepartment(department);
        employee.setDesignation(designation);

        return mapper.toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public EmployeeResponse changeStatus(Long id, EmployeeStatusRequest request) {
        Employee employee = findOrThrow(id);

        if (request.status() == EmployeeStatus.INACTIVE && departmentRepository.existsByHeadId(id)) {
            throw new BusinessRuleException("This employee is a department head. "
                    + "Assign a different head before deactivating them.");
        }

        employee.setStatus(request.status());
        return mapper.toResponse(employeeRepository.save(employee));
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