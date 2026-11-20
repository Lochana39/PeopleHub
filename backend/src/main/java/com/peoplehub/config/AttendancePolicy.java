package com.peoplehub.config;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.peoplehub.entity.AttendanceStatus;

/** The attendance rules and time-zone handling live here, in one place. */
@Component
public class AttendancePolicy {

    private final Clock clock;
    private final ZoneId zone;
    private final LocalTime workStart;
    private final int graceMinutes;
    private final int halfDayMinutes;

    public AttendancePolicy(Clock clock,
                            @Value("${peoplehub.attendance.timezone:Asia/Kolkata}") String timezone,
                            @Value("${peoplehub.attendance.work-start:09:30}") String workStart,
                            @Value("${peoplehub.attendance.grace-minutes:15}") int graceMinutes,
                            @Value("${peoplehub.attendance.half-day-minutes:240}") int halfDayMinutes) {
        this.clock = clock;
        this.zone = ZoneId.of(timezone);
        this.workStart = LocalTime.parse(workStart);
        this.graceMinutes = graceMinutes;
        this.halfDayMinutes = halfDayMinutes;
    }

    public Instant now() {
        return clock.instant();
    }

    public ZoneId zone() {
        return zone;
    }

    public LocalDate localDate(Instant instant) {
        return instant.atZone(zone).toLocalDate();
    }

    public LocalDate today() {
        return localDate(now());
    }

    public LocalDateTime toLocal(Instant instant) {
        return instant == null ? null : LocalDateTime.ofInstant(instant, zone);
    }

    public Instant toInstant(LocalDate date, LocalTime time) {
        return date.atTime(time).atZone(zone).toInstant();
    }

    /** True once the time of day (in the application time zone) is past work start plus the grace period. */
    public boolean graceEnded(Instant instant) {
        LocalTime time = instant.atZone(zone).toLocalTime();
        return time.isAfter(workStart.plusMinutes(graceMinutes));
    }

    public AttendanceStatus statusFor(Instant checkIn, Instant checkOut) {
        if (checkOut != null && Duration.between(checkIn, checkOut).toMinutes() < halfDayMinutes) {
            return AttendanceStatus.HALF_DAY;
        }
        LocalTime checkInTime = checkIn.atZone(zone).toLocalTime();
        boolean late = checkInTime.isAfter(workStart.plusMinutes(graceMinutes));
        return late ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;
    }
}