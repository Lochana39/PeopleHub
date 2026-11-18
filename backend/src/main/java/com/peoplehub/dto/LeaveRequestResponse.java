package com.peoplehub.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.peoplehub.entity.LeaveStatus;

public record LeaveRequestResponse(
        Long id,
        Long employeeId,
        String employeeCode,
        String employeeName,
        String departmentName,
        Long leaveTypeId,
        String leaveTypeName,
        LocalDate startDate,
        LocalDate endDate,
        int days,
        String reason,
        LeaveStatus status,
        String decidedByName,
        Instant decidedAt,
        String rejectionReason,
        Instant createdAt) {
}