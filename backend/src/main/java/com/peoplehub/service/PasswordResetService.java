package com.peoplehub.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.ResetPasswordRequest;
import com.peoplehub.entity.PasswordResetToken;
import com.peoplehub.entity.User;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.repository.PasswordResetTokenRepository;
import com.peoplehub.repository.UserRepository;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final Environment environment;
    private final long tokenMinutes;
    private final String frontendBaseUrl;

    public PasswordResetService(UserRepository userRepository,
                                PasswordResetTokenRepository tokenRepository,
                                PasswordEncoder passwordEncoder,
                                AuditService auditService,
                                Environment environment,
                                @Value("${peoplehub.security.reset-token-minutes:30}") long tokenMinutes,
                                @Value("${peoplehub.frontend.base-url:http://localhost:5173}") String frontendBaseUrl) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.environment = environment;
        this.tokenMinutes = tokenMinutes;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    /** The caller always gets the same answer, so this method never reveals whether the email exists. */
    @Transactional
    public void requestReset(String rawEmail) {
        String email = rawEmail.trim().toLowerCase();

        userRepository.findByEmailWithEmployee(email)
                .filter(User::isActive)
                .ifPresentOrElse(user -> {
                    Instant now = Instant.now();
                    tokenRepository.invalidateOpenTokens(user.getId(), now);

                    String token = generateToken();
                    tokenRepository.save(new PasswordResetToken(hash(token), user,
                            now.plus(tokenMinutes, ChronoUnit.MINUTES)));

                    auditService.recordFor(user.getId(), user.getEmail(), "PASSWORD_RESET_REQUESTED",
                            "User", user.getId(), "A password reset was requested");
                    deliver(user, token);
                }, () -> log.info("Password reset requested for an unknown or inactive account"));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken token = tokenRepository.findByTokenHashWithUser(hash(request.token()))
                .orElseThrow(PasswordResetService::invalidLink);

        Instant now = Instant.now();
        User user = token.getUser();
        if (token.getUsedAt() != null || token.getExpiresAt().isBefore(now) || !user.isActive()) {
            throw invalidLink();
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(false);
        tokenRepository.invalidateOpenTokens(user.getId(), now);

        auditService.recordFor(user.getId(), user.getEmail(), "PASSWORD_RESET_COMPLETED",
                "User", user.getId(), "Password was reset with a reset link");
    }

    // No email service exists yet. In the "dev" profile the link goes to the console so you can test it.
    private void deliver(User user, String token) {
        if (environment.acceptsProfiles(Profiles.of("dev"))) {
            log.warn("DEV ONLY (no email is sent). Password reset link for {}: {}/reset-password?token={}",
                    user.getEmail(), frontendBaseUrl, token);
        } else {
            log.info("Password reset token created for user id {}. Email delivery is not configured.",
                    user.getId());
        }
    }

    private static BadRequestException invalidLink() {
        return new BadRequestException("This password reset link is invalid or has expired");
    }

    private static String generateToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}