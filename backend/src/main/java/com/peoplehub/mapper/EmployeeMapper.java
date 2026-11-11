package com.peoplehub.mapper;

import org.springframework.stereotype.Component;

import com.peoplehub.dto.EmployeeResponse;
import com.peoplehub.entity.Employee;

@Component
public class EmployeeMapper {

    public EmployeeResponse toResponse(Employee employee) {
        return new EmployeeResponse(
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName(),
                employee.getLastName(),
                employee.getFirstName() + " " + employee.getLastName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getAddress(),
                employee.getJoiningDate(),
                employee.getStatus(),
                employee.getDepartment().getId(),
                employee.getDepartment().getName(),
                employee.getDesignation().getId(),
                employee.getDesignation().getTitle(),
                employee.getCreatedAt());
    }
}