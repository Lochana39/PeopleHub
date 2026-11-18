package com.peoplehub.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LeaveTypeRequest(

        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name must be at most 100 characters")
        String name,

        @Size(max = 255, message = "Description must be at most 255 characters")
        String description,

        @NotNull(message = "Annual days is required")
        @Min(value = 0, message = "Annual days cannot be negative")
        @Max(value = 365, message = "Annual days cannot be more than 365")
        Integer annualDays,

        @NotNull(message = "requiresBalance is required (true or false)")
        Boolean requiresBalance,

        // Optional. New types are active unless you say otherwise.
        Boolean active) {
}