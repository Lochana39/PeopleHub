package com.peoplehub.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import com.peoplehub.entity.AttendanceStatus;

class AttendancePolicyTest {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private AttendancePolicy policy() {
        return policyAt("2026-11-20T04:30:00Z");
    }

    private AttendancePolicy policyAt(String utcInstant) {
        Clock clock = Clock.fixed(Instant.parse(utcInstant), ZoneOffset.UTC);
        // Work starts 09:30, 15 minutes of grace, and under 240 minutes (4 hours) is a half day.
        return new AttendancePolicy(clock, "Asia/Kolkata", "09:30", 15, 240);
    }

    private Instant india(String localDateTime) {
        return LocalDateTime.parse(localDateTime).atZone(INDIA).toInstant();
    }

    @Test
    void checkInAtTheEndOfTheGracePeriodIsPresent() {
        assertThat(policy().statusFor(india("2026-11-20T09:45:00"), null))
                .isEqualTo(AttendanceStatus.PRESENT);
    }

    @Test
    void oneMinutePastTheGracePeriodIsLate() {
        assertThat(policy().statusFor(india("2026-11-20T09:46:00"), null))
                .isEqualTo(AttendanceStatus.LATE);
    }

    @Test
    void anEarlyCheckInIsPresent() {
        assertThat(policy().statusFor(india("2026-11-20T08:50:00"), null))
                .isEqualTo(AttendanceStatus.PRESENT);
    }

    @Test
    void lessThanFourHoursIsAHalfDay() {
        assertThat(policy().statusFor(india("2026-11-20T09:00:00"), india("2026-11-20T12:59:00")))
                .isEqualTo(AttendanceStatus.HALF_DAY);
    }

    @Test
    void exactlyFourHoursIsNotAHalfDay() {
        assertThat(policy().statusFor(india("2026-11-20T09:00:00"), india("2026-11-20T13:00:00")))
                .isEqualTo(AttendanceStatus.PRESENT);
    }

    @Test
    void aLateShortDayIsStillAHalfDay() {
        assertThat(policy().statusFor(india("2026-11-20T10:30:00"), india("2026-11-20T12:00:00")))
                .isEqualTo(AttendanceStatus.HALF_DAY);
    }

    @Test
    void graceEndsAfterNineFortyFive() {
        assertThat(policy().graceEnded(india("2026-11-20T09:45:00"))).isFalse();
        assertThat(policy().graceEnded(india("2026-11-20T09:46:00"))).isTrue();
    }

    @Test
    void todayFollowsTheApplicationTimeZone() {
        // 20:00 UTC on the 19th is already 01:30 on the 20th in India.
        assertThat(policyAt("2026-11-19T20:00:00Z").today()).isEqualTo(LocalDate.of(2026, 11, 20));
    }

    @Test
    void localTimesAreConvertedToUtc() {
        assertThat(policy().toInstant(LocalDate.of(2026, 11, 20), LocalTime.of(9, 30)))
                .isEqualTo(Instant.parse("2026-11-20T04:00:00Z"));
    }
}