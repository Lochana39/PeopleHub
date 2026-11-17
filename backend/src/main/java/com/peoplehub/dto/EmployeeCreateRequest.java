package com.peoplehub.dto;

import java.time.LocalDate;

import com.peoplehub.entity.Role;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmployeeCreateRequest(

        @NotBlank(message = "Employee code is required")
        @Pattern(regexp = "^[A-Za-z0-9-]{3,20}$",
                message = "Employee code must be 3-20 letters, digits or hyphens")
        String employeeCode,

        @NotBlank(message = "First name is required")
        @Size(max = 80, message = "First name must be at most 80 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 80, message = "Last name must be at most 80 characters")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be a valid address")
        @Size(max = 150, message = "Email must be at most 150 characters")
        String email,

        @Pattern(regexp = "^[+]?[0-9 -]{7,20}$",
                message = "Phone must be 7-20 digits and may start with +")
        String phone,

        @Size(max = 255, message = "Address must be at most 255 characters")
        String address,

        @NotNull(message = "Joining date is required")
        LocalDate joiningDate,

        @NotNull(message = "Department is required")
        Long departmentId,

        @NotNull(message = "Designation is required")
        Long designationId,

        // Optional. Defaults to EMPLOYEE. Only ADMIN may assign ADMIN or HR.
        Role role) {
}