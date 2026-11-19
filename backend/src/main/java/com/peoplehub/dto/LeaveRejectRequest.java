package com.peoplehub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LeaveRejectRequest(

        @NotBlank(message = "A rejection reason is required")
        @Size(max = 255, message = "Reason must be at most 255 characters")
        String reason) {
}