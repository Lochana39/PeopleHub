package com.peoplehub.dto;

/** For leave types without a balance (requiresBalance = false) the day counts are null. */
public record LeaveBalanceResponse(
        Long leaveTypeId,
        String leaveTypeName,
        int year,
        boolean requiresBalance,
        Integer allocatedDays,
        Integer usedDays,
        Integer pendingDays,
        Integer availableDays) {
}