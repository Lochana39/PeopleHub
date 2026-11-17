package com.peoplehub.dto;

import com.peoplehub.entity.Role;

public record AccountCredentials(
        Long userId,
        String email,
        Role role,
        String temporaryPassword,
        boolean mustChangePassword) {
}