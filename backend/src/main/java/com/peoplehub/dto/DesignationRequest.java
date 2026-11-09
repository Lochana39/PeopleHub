package com.peoplehub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DesignationRequest(

        @NotBlank(message = "Designation title is required")
        @Size(max = 100, message = "Title must be at most 100 characters")
        String title) {
}