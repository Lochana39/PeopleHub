package com.peoplehub.dto;

import com.peoplehub.entity.Employee;
import com.peoplehub.entity.Role;
import com.peoplehub.entity.User;

public record AuthUserResponse(
        Long id,
        String email,
        Role role,
        Long employeeId,
        String employeeCode,
        String fullName,
        boolean mustChangePassword) {

    public static AuthUserResponse from(User user) {
        Employee employee = user.getEmployee();
        return new AuthUserResponse(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                employee.getId(),
                employee.getEmployeeCode(),
                employee.getFirstName() + " " + employee.getLastName(),
                user.isMustChangePassword());
    }
}