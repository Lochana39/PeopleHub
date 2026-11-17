package com.peoplehub.dto;

import java.time.LocalTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Times are in the application time zone, on the day of the record being corrected. */
public record AttendanceCorrectionRequest(

        LocalTime checkInTime,

        LocalTime checkOutTime,

        @NotBlank(message = "A reason for the correction is required")
        @Size(max = 255, message = "Reason must be at most 255 characters")
        String reason) {
}