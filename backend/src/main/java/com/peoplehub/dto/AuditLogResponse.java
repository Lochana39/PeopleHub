package com.peoplehub.dto;

import java.time.Instant;

public record AuditLogResponse(
        Long id,
        Instant createdAt,
        Long actorUserId,
        String actorEmail,
        String action,
        String entityType,
        Long entityId,
        String details) {
}