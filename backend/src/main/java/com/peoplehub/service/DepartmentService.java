package com.peoplehub.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.DepartmentRequest;
import com.peoplehub.dto.DepartmentResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.exception.BusinessRuleException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.DepartmentMapper;
import com.peoplehub.repository.DepartmentRepository;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.validation.PageRequestFactory;

@Service
public class DepartmentService {

    private static final List<String> SORT_FIELDS = List.of("name", "createdAt");

    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentMapper mapper;
    private final AuditService auditService;

    public DepartmentService(DepartmentRepository departmentRepository,
                             EmployeeRepository employeeRepository,
                             DepartmentMapper mapper,
                             AuditService auditService) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public PageResponse<DepartmentResponse> list(String search, int page, int size,
                                                 String sortBy, String direction) {
        Pageable pageable = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "name");
        Page<Department> result = (search == null || search.isBlank())
                ? departmentRepository.findAll(pageable)
                : departmentRepository.findByNameContainingIgnoreCase(search.trim(), pageable);
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public DepartmentResponse get(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String name = request.name().trim();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("A department named '" + name + "' already exists");
        }
        if (request.headEmployeeId() != null) {
            throw new BusinessRuleException("A department head can only be assigned after the department "
                    + "has employees. Create the department first, then update it.");
        }
        Department department = departmentRepository.save(new Department(name, normalize(request.description())));
        auditService.record("DEPARTMENT_CREATED", "Department", department.getId(),
                "Created department " + name);
        return toResponse(department);
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = findOrThrow(id);

        String name = request.name().trim();
        if (departmentRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("A department named '" + name + "' already exists");
        }

        department.setName(name);
        department.setDescription(normalize(request.description()));
        department.setHead(resolveHead(request.headEmployeeId(), id));

        Department saved = departmentRepository.save(department);
        auditService.record("DEPARTMENT_UPDATED", "Department", id, "Updated department " + name);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Department department = findOrThrow(id);
        if (employeeRepository.existsByDepartmentId(id)) {
            throw new BusinessRuleException("Cannot delete a department that still has employees. "
                    + "Move or deactivate them first.");
        }
        String name = department.getName();
        departmentRepository.delete(department);
        auditService.record("DEPARTMENT_DELETED", "Department", id, "Deleted department " + name);
    }

    private Employee resolveHead(Long headEmployeeId, Long departmentId) {
        if (headEmployeeId == null) {
            return null;
        }
        Employee employee = employeeRepository.findById(headEmployeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", headEmployeeId));
        if (!employeeRepository.existsByIdAndDepartmentId(headEmployeeId, departmentId)) {
            throw new BusinessRuleException("The department head must be an employee of this department");
        }
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("The department head must be an active employee");
        }
        return employee;
    }

    private Department findOrThrow(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private DepartmentResponse toResponse(Department department) {
        return mapper.toResponse(department, employeeRepository.countByDepartmentId(department.getId()));
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}