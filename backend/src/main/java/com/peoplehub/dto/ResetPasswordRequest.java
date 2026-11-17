package com.peoplehub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "Reset token is required")
        @Size(max = 200, message = "Reset token is too long")
        String token,

        @NotBlank(message = "New password is required")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{10,72}$",
                message = "New password must be 10-72 characters with at least one letter and one digit")
        String newPassword) {
}