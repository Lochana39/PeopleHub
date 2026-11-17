package com.peoplehub.service;

import java.time.Instant;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.AuthUserResponse;
import com.peoplehub.dto.ChangePasswordRequest;
import com.peoplehub.dto.LoginRequest;
import com.peoplehub.dto.LoginResponse;
import com.peoplehub.entity.User;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.InvalidCredentialsException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.repository.UserRepository;
import com.peoplehub.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final String dummyHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        // Used so an unknown email takes about as long as a wrong password (no easy email guessing).
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailWithEmployee(email).orElse(null);

        if (user == null) {
            passwordEncoder.matches(request.password(), dummyHash);
            throw new InvalidCredentialsException();
        }

        boolean passwordMatches = passwordEncoder.matches(request.password(), user.getPasswordHash());
        // Same message for wrong password and for deactivated accounts, so nothing is revealed.
        if (!passwordMatches || !user.isActive()) {
            throw new InvalidCredentialsException();
        }

        user.setLastLoginAt(Instant.now());
        String token = jwtService.generateToken(user);
        return new LoginResponse(token, "Bearer", jwtService.getExpirationSeconds(), AuthUserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public AuthUserResponse currentUser(Long userId) {
        User user = userRepository.findByIdWithEmployee(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        return AuthUserResponse.from(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findByIdWithEmployee(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from the current password");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(false);
        auditService.record("PASSWORD_CHANGED", "User", userId, "Password was changed by the user");
    }
}