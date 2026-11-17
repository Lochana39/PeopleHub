package com.peoplehub.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.peoplehub.entity.AttendanceStatus;

public record AttendanceResponse(
        Long id,
        Long employeeId,
        String employeeCode,
        String employeeName,
        String departmentName,
        LocalDate workDate,
        Instant checkInAt,
        Instant checkOutAt,
        LocalDateTime checkInLocal,
        LocalDateTime checkOutLocal,
        AttendanceStatus status,
        Long workedMinutes,
        boolean missingCheckOut,
        boolean corrected,
        String correctionReason) {
}