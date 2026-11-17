package com.peoplehub.security;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.peoplehub.entity.Role;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    private static PeopleHubAuthenticationToken current() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof PeopleHubAuthenticationToken token) {
            return token;
        }
        throw new AuthenticationCredentialsNotFoundException("No authenticated user");
    }

    public static Long currentUserId() {
        return current().getUserId();
    }

    public static Long currentEmployeeId() {
        return current().getEmployeeId();
    }

    public static Role currentRole() {
        return current().getRole();
    }
}