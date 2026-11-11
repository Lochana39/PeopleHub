package com.peoplehub.mapper;

import org.springframework.stereotype.Component;

import com.peoplehub.dto.DepartmentResponse;
import com.peoplehub.entity.Department;
import com.peoplehub.entity.Employee;

@Component
public class DepartmentMapper {

    public DepartmentResponse toResponse(Department department, long employeeCount) {
        Employee head = department.getHead();
        return new DepartmentResponse(
                department.getId(),
                department.getName(),
                department.getDescription(),
                head == null ? null : head.getId(),
                head == null ? null : head.getFirstName() + " " + head.getLastName(),
                employeeCount);
    }
}