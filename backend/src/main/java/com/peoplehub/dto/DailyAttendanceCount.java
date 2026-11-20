package com.peoplehub.dto;

import java.time.LocalDate;

public record DailyAttendanceCount(
        LocalDate date,
        boolean workingDay,
        int checkedIn,
        int onTime,
        int late,
        int halfDay) {
}