package com.peoplehub.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.dto.ProfileUpdateRequest;
import com.peoplehub.entity.Employee;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.EmployeeMapper;
import com.peoplehub.repository.EmployeeRepository;
import com.peoplehub.security.SecurityUtils;

@Service
public class ProfileService {

    private final EmployeeRepository employeeRepository;
    private final EmployeeMapper mapper;

    public ProfileService(EmployeeRepository employeeRepository, EmployeeMapper mapper) {
        this.employeeRepository = employeeRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public EmployeeResponse get() {
        return mapper.toResponse(currentEmployee());
    }

    @Transactional
    public EmployeeResponse update(ProfileUpdateRequest request) {
        Employee employee = currentEmployee();
        employee.setPhone(normalize(request.phone()));
        employee.setAddress(normalize(request.address()));
        return mapper.toResponse(employeeRepository.save(employee));
    }

    private Employee currentEmployee() {
        Long id = SecurityUtils.currentEmployeeId();
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}