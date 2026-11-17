package com.peoplehub.security;

import java.util.Collection;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import com.peoplehub.entity.Role;

/** The logged-in user for the current request, with the extra details our code needs. */
public class PeopleHubAuthenticationToken extends JwtAuthenticationToken {

    private static final long serialVersionUID = 1L;

    private final Long userId;
    private final Long employeeId;
    private final Role role;
    private final boolean mustChangePassword;

    public PeopleHubAuthenticationToken(Jwt jwt, Collection<? extends GrantedAuthority> authorities,
                                        String name, Long userId, Long employeeId, Role role,
                                        boolean mustChangePassword) {
        super(jwt, authorities, name);
        this.userId = userId;
        this.employeeId = employeeId;
        this.role = role;
        this.mustChangePassword = mustChangePassword;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public Role getRole() {
        return role;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }
}