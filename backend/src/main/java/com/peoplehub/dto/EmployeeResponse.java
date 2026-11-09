package com.peoplehub.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.peoplehub.entity.EmployeeStatus;

public record EmployeeResponse(
        Long id,
        String employeeCode,
        String firstName,
        String lastName,
        String fullName,
        String email,
        String phone,
        String address,
        LocalDate joiningDate,
        EmployeeStatus status,
        Long departmentId,
        String departmentName,
        Long designationId,
        String designationTitle,
        Instant createdAt) {
}