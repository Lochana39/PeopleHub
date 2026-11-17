package com.peoplehub.dto;

import com.peoplehub.entity.Role;

import jakarta.validation.constraints.NotNull;

public record RoleRequest(

        @NotNull(message = "Role is required (ADMIN, HR or EMPLOYEE)")
        Role role) {
}