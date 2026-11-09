package com.peoplehub.dto;

public record DepartmentResponse(
        Long id,
        String name,
        String description,
        Long headEmployeeId,
        String headEmployeeName,
        long employeeCount) {
}