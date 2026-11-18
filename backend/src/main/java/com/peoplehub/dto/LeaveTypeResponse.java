package com.peoplehub.dto;

public record LeaveTypeResponse(
        Long id,
        String name,
        String description,
        int annualDays,
        boolean requiresBalance,
        boolean active) {
}