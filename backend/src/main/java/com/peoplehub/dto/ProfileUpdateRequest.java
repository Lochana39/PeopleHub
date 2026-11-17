package com.peoplehub.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The only fields an employee may change about themselves. */
public record ProfileUpdateRequest(

        @Pattern(regexp = "^[+]?[0-9 -]{7,20}$",
                message = "Phone must be 7-20 digits and may start with +")
        String phone,

        @Size(max = 255, message = "Address must be at most 255 characters")
        String address) {
}