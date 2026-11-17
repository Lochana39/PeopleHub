package com.peoplehub.dto;

import java.util.List;

public record AttendanceMonthlyReport(
        String month,
        int workingDays,
        List<AttendanceSummaryRow> rows) {
}