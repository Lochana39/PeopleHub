package com.peoplehub.dto;

public record AttendanceSummaryRow(
        Long employeeId,
        String employeeCode,
        String fullName,
        String departmentName,
        int daysRecorded,
        int presentDays,
        int lateDays,
        int halfDays,
        int leaveDays,
        int absentDays,
        int missingCheckOuts,
        long totalWorkedMinutes) {
}