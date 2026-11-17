package com.peoplehub.dto;

import java.time.LocalDate;

public record AttendanceTodayResponse(
        LocalDate date,
        String timezone,
        String state,
        AttendanceResponse record) {
}