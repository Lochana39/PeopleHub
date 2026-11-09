package com.peoplehub.dto;

import com.peoplehub.entity.EmployeeStatus;

import jakarta.validation.constraints.NotNull;

public record EmployeeStatusRequest(

        @NotNull(message = "Status is required (ACTIVE or INACTIVE)")
        EmployeeStatus status) {
}